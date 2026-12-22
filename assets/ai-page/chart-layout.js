// Try nearby positions around each result before reaching farther into the plot.
const directionCount = 32;
const directions = Array.from({ length: directionCount }, (_, step) => {
  const angle = (step / directionCount) * 2 * Math.PI;
  return { x: Math.cos(angle), y: Math.sin(angle) };
});
const collisionOffsets = [
  { x: 0, y: 0, length: 0 },
  ...[34, 48, 64, 80].flatMap((length) =>
    directions.map(({ x, y }) => ({ x: x * length, y: y * length, length }))
  )
];
// Follow the edges of a rectangle so even long names can fit directly above a logo.
const labelDirections = directions.map(({ x, y }) => {
  const scale = Math.max(Math.abs(x), Math.abs(y));
  return { x: x / scale, y: y / scale };
});
// Fall back to a tight 3px gap only when the roomier positions are blocked.
const labelGaps = [5, 15, 25, 40, 60, 80, 100, 120, 3];

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

// Reserve every measurement up front so an earlier logo can't hide a later pin.
export function placePoints(models, coordinates, width, height, connectors = []) {
  // In narrow plots, smaller buttons and more space around displaced logos
  // leave room for their names.
  const compact = width < 700;
  const pointSize = compact ? 24 : 28;
  const minimumSeparation = Math.round(pointSize * 1.2);
  const preferredSeparation = compact ? 52 : pointSize;
  const radius = pointSize / 2;
  const origins = models.map((item) => coordinates(item));
  const placed = [];
  for (const [index, item] of models.entries()) {
    const origin = origins[index];
    const coversConnector = (point) =>
      connectors.some(
        ({ name, from, to }) =>
          name !== item.model.name && distanceToSegment(point, from, to) < radius + 3
      );
    let position = origin;
    let bestCost = Infinity;
    let blocked;
    for (const { x, y, length } of collisionOffsets) {
      // Offsets are sorted by length, the minimum possible cost.
      if (length > bestCost || (length === bestCost && !blocked)) break;
      const candidate = { x: origin.x + x, y: origin.y + y };
      if (
        candidate.x < radius ||
        candidate.x > width - radius ||
        candidate.y < radius ||
        candidate.y > height - radius
      )
        continue;
      // Avoid covering logos or pins first, then crossing a line. Among clear
      // options prefer a short line with room for a label.
      let cost = length;
      for (const other of placed) {
        const gap = distance(candidate, other.position);
        cost += 1000 * Math.max(0, minimumSeparation - gap);
        if (length) cost += Math.max(0, preferredSeparation - gap);
        if (
          distanceToSegment(other.position, origin, candidate) < radius + 2 ||
          distanceToSegment(candidate, other.origin, other.position) < radius + 2 ||
          linesCross(origin, candidate, other.origin, other.position)
        )
          cost += 500;
      }
      for (const [i, pin] of origins.entries()) {
        if (i === index) continue;
        const gap = distance(candidate, pin);
        // Allow for the 3px pin radius, its 1px outline and 3px of space.
        cost += 1000 * Math.max(0, radius + 7 - gap);
        if (length) {
          cost += Math.max(0, preferredSeparation - gap);
          if (distanceToSegment(pin, origin, candidate) < Math.min(9, distance(pin, origin)))
            cost += 100;
        }
      }
      if (cost < bestCost) {
        position = candidate;
        bestCost = cost;
        blocked =
          length && coversConnector(candidate)
            ? { point: candidate, length, shift: Infinity }
            : null;
      } else if (cost === bestCost && length === blocked?.length && !coversConnector(candidate)) {
        // Among equally good positions, clear the dashed line with the smallest
        // shift from the original choice. Prefer the higher of two symmetric options.
        const shift = Math.round(distance(candidate, blocked.point));
        if (shift < blocked.shift || (shift === blocked.shift && candidate.y < position.y)) {
          position = candidate;
          blocked.shift = shift;
        }
      }
    }
    placed.push({ item, origin, position, pointSize });
  }
  return placed;
}

function overlapArea(a, b, gap = 6) {
  return (
    Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left) + gap) *
    Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) + gap)
  );
}

function linesCross(a, b, c, d) {
  function side(p, q, r) {
    return (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
  }
  return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
}

function lineBounds(a, b) {
  return {
    left: Math.min(a.x, b.x),
    right: Math.max(a.x, b.x),
    top: Math.min(a.y, b.y),
    bottom: Math.max(a.y, b.y)
  };
}

function labelConflict(a, b) {
  const blocked =
    overlapArea(a.bounds, b.line, 2) ||
    overlapArea(b.bounds, a.line, 2) ||
    linesCross(a.marker, a.edge, b.marker, b.edge);
  return (
    overlapArea(a.bounds, b.bounds) +
    1000 * overlapArea(a.bounds, b.bounds, 0) +
    (blocked ? 2000 : 0)
  );
}

function clamp(value, minimum, maximum) {
  return Math.min(Math.max(value, minimum), maximum);
}

function distanceToSegment(point, from, to) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (!dx && !dy) return distance(from, point);
  const t = clamp(((point.x - from.x) * dx + (point.y - from.y) * dy) / (dx * dx + dy * dy), 0, 1);
  return Math.hypot(from.x + dx * t - point.x, from.y + dy * t - point.y);
}

function nearestEdge(point, bounds) {
  return {
    x: clamp(point.x, bounds.left, bounds.right),
    y: clamp(point.y, bounds.top, bounds.bottom)
  };
}

// Labels need DOM measurements after markers are rendered. Measure each label once,
// then search for the arrangement where labels cover neither each other nor markers.
export function positionLabels(plot, points) {
  const plotBounds = plot.getBoundingClientRect();
  // Plain numbers keep the search fast; DOMRect getters are slow in a hot loop.
  function measure(point, outline = 0) {
    const { left, right, top, bottom } = point.getBoundingClientRect();
    return {
      left: left - outline,
      right: right + outline,
      top: top - outline,
      bottom: bottom + outline,
      x: (left + right) / 2,
      y: (top + bottom) / 2,
      radius: (right - left) / 2 + outline
    };
  }
  const markers = points.map((point) => measure(point));
  const pinLines = [];
  const obstacles = [...markers];
  points.forEach((point, index) => {
    const pin = point.querySelector('.ai__benchmark-pin');
    if (!pin) return;
    // The white outline is a shadow, so the DOM bounds omit it.
    const dot = measure(pin, 1);
    pinLines.push({ dot, logo: markers[index], bounds: lineBounds(dot, markers[index]) });
    obstacles.push(dot);
  });
  const options = points.map((point, index) => {
    const marker = markers[index];
    const { x, y, radius } = marker;
    const { width, height } = point.querySelector('span').getBoundingClientRect();
    const all = labelGaps.flatMap((gap, level) =>
      labelDirections.map((direction) => {
        // Labels that would leave the plot slide back inside it.
        const left = clamp(
          x + direction.x * (radius + gap + width / 2) - width / 2,
          plotBounds.left,
          plotBounds.right - width
        );
        const top = clamp(
          y + direction.y * (radius + gap + height / 2) - height / 2,
          plotBounds.top,
          plotBounds.bottom - height
        );
        const bounds = { left, right: left + width, top, bottom: top + height };
        const edge = nearestEdge(marker, bounds);
        const line = lineBounds(edge, marker);
        // Covering a result costs more than obstructing a line or moving farther away.
        let cost = level * 40 + 0.1 * Math.hypot(left + width / 2 - x, top + height / 2 - y);
        for (const other of obstacles) {
          if (distance(nearestEdge(other, bounds), other) < other.radius) cost += 100000;
          if (other === marker) continue;
          cost += overlapArea(bounds, other);
          if (distanceToSegment(other, edge, marker) < other.radius + 2) cost += 2000;
        }
        for (const pin of pinLines) {
          if (overlapArea(bounds, pin.bounds, 2)) cost += 5000;
          if (linesCross(edge, marker, pin.dot, pin.logo)) cost += 2000;
        }
        return { bounds, edge, line, marker, cost };
      })
    );
    return all.sort((a, b) => a.cost - b.cost);
  });

  const chosen = chooseLabels(options);
  points.forEach((point, index) => {
    const { bounds, edge } = chosen[index];
    const marker = markers[index];
    const label = point.querySelector('span');
    // The label is positioned inside the marker's border.
    label.style.left = `${bounds.left - marker.left - point.clientLeft}px`;
    label.style.top = `${bounds.top - marker.top - point.clientTop}px`;
    // Labels placed further out get a line from their nearest edge toward the marker.
    const length = distance(marker, edge) - marker.radius - 3;
    if (length > 6) {
      label.style.setProperty('--leader-x', `${edge.x - bounds.left}px`);
      label.style.setProperty('--leader-y', `${edge.y - bounds.top}px`);
      label.style.setProperty('--leader-length', `${length}px`);
      label.style.setProperty(
        '--leader-angle',
        `${Math.atan2(marker.y - edge.y, marker.x - edge.x)}rad`
      );
    } else {
      label.style.removeProperty('--leader-length');
    }
  });
}

function chooseLabels(options) {
  // Give each label a turn at choosing first. This keeps the search bounded even
  // when the few positions near a cluster are needed by several labels.
  const order = options.map((_, i) => i).sort((a, b) => options[b][0].cost - options[a][0].cost);
  let best = { cost: Infinity };
  for (let start = 0; start < order.length; start++) {
    const chosen = [];
    let cost = 0;
    for (const index of order) {
      let lowest = Infinity;
      let choice;
      for (const option of options[index]) {
        if (option.cost >= lowest) break;
        const total = chosen.reduce(
          (sum, other) => sum + labelConflict(option, other),
          option.cost
        );
        if (total < lowest) {
          lowest = total;
          choice = option;
        }
      }
      chosen[index] = choice;
      cost += lowest;
      if (cost >= best.cost) break;
    }
    if (cost < best.cost) best = { cost, chosen };
    order.push(order.shift());
  }

  return best.chosen;
}
