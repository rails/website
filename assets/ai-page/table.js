import { appendText } from './dom.js';
import {
  formatCost,
  formatDuration,
  formatInteger,
  formatPercentage,
  scoreClass,
  scoreThresholds
} from './format.js';

const columns = [
  { key: 'accuracy', property: 'accuracy', format: formatPercentage },
  { key: 'speed', property: 'duration', format: formatDuration },
  { key: 'tokens', property: 'tokensPerRun', format: formatInteger },
  { key: 'cost', property: 'costPerRun', format: formatCost }
];

export function sortModels(models, key, direction) {
  const property = columns.find((column) => column.key === key)?.property;
  const value = (item) => (key === 'model' ? item.model.name.toLowerCase() : item[property]);
  return models.slice().sort((a, b) => {
    const av = value(a);
    const bv = value(b);
    // Unpriced results follow measured results in either direction.
    if (av == null && bv != null) return 1;
    if (bv == null && av != null) return -1;
    if (av != null && bv != null && av !== bv)
      return (av < bv ? -1 : 1) * (direction === 'asc' ? 1 : -1);
    if (key === 'model' && a.model.agent !== b.model.agent)
      return a.model.agent.localeCompare(b.model.agent) * (direction === 'asc' ? 1 : -1);
    if (key === 'accuracy' && a.tokensPerRun !== b.tokensPerRun)
      return a.tokensPerRun - b.tokensPerRun;
    return a.model.name.localeCompare(b.model.name) || a.model.id.localeCompare(b.model.id);
  });
}

export function createTable(root, vendors, percentiles) {
  const table = root.querySelector('[data-sortable-table]');
  const tbody = table.querySelector('[data-benchmark-results]');
  const headers = [...table.querySelectorAll('thead th')];
  let models = [];
  let sortKey = 'accuracy';
  let sortDirection = 'desc';

  function detailsButton(parent, model, text, className, label) {
    const button = appendText(parent, 'button', text, className);
    button.type = 'button';
    button.dataset.evalDetails = '';
    button.dataset.modelId = model.id;
    const configuration = [model.name, model.effort, model.agent].filter(Boolean).join(', ');
    button.setAttribute('aria-label', `View ${configuration}: ${label}`);
    return button;
  }

  function modelRow(item, thresholds) {
    const { model } = item;
    // Explicit roles keep table semantics when CSS changes the display on smaller screens.
    const row = document.createElement('tr');
    row.setAttribute('role', 'row');
    row.dataset.model = model.name;
    row.dataset.modelId = model.id;
    const modelCell = document.createElement('th');
    modelCell.scope = 'row';
    modelCell.setAttribute('role', 'rowheader');
    const button = detailsButton(
      modelCell,
      model,
      '',
      'ai__model ai__model--button',
      'evaluation details'
    );
    const vendor = vendors.get(model.vendor_id);
    const logo = document.createElement('img');
    Object.assign(logo, { src: vendor.logo, alt: vendor.name, width: 24, height: 24 });
    button.append(logo);
    const label = appendText(button, 'span', model.name, 'ai__model__label');
    if (model.effort) {
      label.append(' ');
      appendText(label, 'span', model.effort, 'ai__model__effort');
    }
    label.append(' ');
    appendText(label, 'span', model.agent, 'ai__model__agent');
    row.append(modelCell);
    for (const column of columns) {
      const value = item[column.property];
      const text = column.format(value);
      const cell = appendText(row, 'td', '');
      cell.setAttribute('role', 'cell');
      cell.dataset.sortColumn = column.key;
      cell.dataset.sortValue = value ?? '';
      const className = `ai__score ai__score--button ${scoreClass(thresholds, column.key, value)}`;
      detailsButton(cell, model, text, className, `${column.key} ${text} details`);
    }
    row.addEventListener('click', (event) => {
      // A drag to select text also ends in a click.
      if (!event.target.closest('button') && !window.getSelection().toString()) button.click();
    });
    return row;
  }

  function render() {
    const thresholds = Object.fromEntries(
      columns.map(({ key, property }) => [
        key,
        scoreThresholds(
          key,
          models.map((item) => item[property]),
          percentiles[key]
        )
      ])
    );
    tbody.replaceChildren(
      ...sortModels(models, sortKey, sortDirection).map((item) => modelRow(item, thresholds))
    );
    for (const header of headers) header.removeAttribute('aria-sort');
    table
      .querySelector(`[data-sort-key="${sortKey}"]`)
      .closest('th')
      .setAttribute('aria-sort', sortDirection === 'asc' ? 'ascending' : 'descending');
    updateStuck();
  }

  for (const button of table.querySelectorAll('[data-sort-key]')) {
    button.addEventListener('click', () => {
      const key = button.dataset.sortKey;
      sortDirection =
        sortKey === key
          ? sortDirection === 'asc'
            ? 'desc'
            : 'asc'
          : key === 'accuracy'
            ? 'desc'
            : 'asc';
      sortKey = key;
      render();
    });
  }

  // The header is CSS sticky; measure how far it has moved down the table to style it.
  function updateStuck() {
    const { top, height } = table.getBoundingClientRect();
    const header = headers[0].getBoundingClientRect();
    const offset = header.top - top;
    table.classList.toggle('is-stuck', offset > 1);
    table.classList.toggle('is-stuck-bottom', offset > 1 && offset >= height - header.height - 1);
  }
  window.addEventListener('scroll', updateStuck, { passive: true });
  window.addEventListener('resize', updateStuck);

  return {
    render(results) {
      models = results;
      render();
    }
  };
}
