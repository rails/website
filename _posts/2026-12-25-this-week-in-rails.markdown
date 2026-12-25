---
layout: post
title: "Merry Ruby Christmas"
categories: news
author: Claudio Baccigalupo
og_image: assets/images/this-week-in-rails.png
published: true
date: 2026-12-25
---


Hi, it's [Claudio Baccigalupo](https://claudio.baccigalupo.com). Happy holidays from the entire This Week In Rails team.

[Ruby 4.1.0 released](https://www.ruby-lang.org/en/news/2026/12/25/ruby-4-1-0-released/)  
Faster ZJIT, parallel execution, lower memory usage and more: our favorite programming language gets even better.

[The Rails Foundation's wrap-up](https://rubyonrails.org/2026/12/21/2026-wrap-up-rails-foundation)  
2026 was a year of great achievements (new guides, tutorials, benchmarks and Rails World).

---

And now the main changes in the 505 PRs that were merged into rails/rails.

[Introduce executor deadlines](https://github.com/rails/rails/pull/59822)  
The idea is to set a timeout for the whole unit of work (request or job) via the executor, and then for all network clients to ensure they're never issuing a blocking operation with a timeout that would result in going over the deadline.

[Add `--package-manager` option to rails new](https://github.com/rails/rails/pull/56637)  
Yarn remains the default for apps that use Node.js. When `--javascript=bun` is specified, Bun is used automatically. For npm and pnpm, Rails uses the package manager in the generated `bin/setup`, Dockerfile, and CI configuration.

[Add set_current_time_zone_from to controllers](https://github.com/rails/rails/pull/56852)  
It's now easier to run actions in the visitor's time zone.

[Show previews of files in the Action Text editor](https://github.com/rails/rails/pull/60904)  
Videos, PDFs, and HEIC no longer show previews as broken images.

[Schedule jobs by the calendar when wait is a duration](https://github.com/rails/rails/pull/60635)  
Calling `HelloJob.set(wait: 1.month).perform_later` would schedule the job 30.4 days from now (average length of a month).
Now the real month is respected, including any DST change.

[Keep encryption on a redeclared attribute](https://github.com/rails/rails/pull/60695)  
`encrypts :name` followed by `attribute :name, :string` now keeps the attribute encrypted.

[New accessibility guide](https://github.com/rails/rails/pull/57293)  
Covers [why accessibility matters](https://edgeguides.rubyonrails.org/accessibility.html)) and how to write and test accessible code.

[Add load hooks to Active Storage controllers](https://github.com/rails/rails/pull/58452)  
Applications can now apply their own logic such as authentication or authorization:
```ruby
ActiveSupport.on_load(:active_storage_blobs_proxy_controller) do
  include BlobAuthorization
end
```


[New limits_per_record option in Active Record](https://github.com/rails/rails/pull/60798)  
When set to `true`, a `limit` or `offset` in the scope picks each record's own associated records, rather than being ignored by `eager_load` and applied as a whole by `preload`.
```ruby
class Author < ApplicationRecord
  has_many :top_posts, -> { order(id: :desc).limit(2) },
    class_name: "Post", limits_per_record: true
end

authors = Author.order(:id).limit(3)

authors.preload(:top_posts).map { |author| author.top_posts.size }
# Before: [0, 1, 1]  # two posts in total, shared out between the owners
# After:  [2, 2, 2]

authors.eager_load(:top_posts).map { |author| author.top_posts.size }
# Before: [5, 3, 2]  # the limit is gone
# After:  [2, 2, 2]
```

[Keep private in Cache-Control: private, no-cache](https://github.com/rails/rails/pull/60651)  
Setting `response.headers["Cache-Control"] = "private, no-cache"` would only set `Cache-Control: no-cache` and skip the `private` part.

[Extend normalizes to store accessors](https://github.com/rails/rails/pull/60769)  
`normalizes` can now be used on store accessors:

```ruby
class User < ActiveRecord::Base
  store :extra_data, accessors: [:homepage], coder: JSON
  normalizes :homepage, with: -> { _1.strip.downcase }
end

User.new(homepage: "  http://Example.Com  ").homepage
# => "http://example.com"
```

[Remove deprecated Rails 8.1 code in Active Record](https://github.com/rails/rails/pull/60574)  
Deprecated code was also removed in [routes](https://github.com/rails/rails/pull/60573), [Action Pack](https://github.com/rails/rails/pull/60572), [Active Support](https://github.com/rails/rails/pull/60571), [Active Job](https://github.com/rails/rails/pull/60570).

[Escape proc defaults for _html keys](https://github.com/rails/rails/pull/60933)  
Fix an XSS hole when using HTML keys in controllers and mailers.

[Raise after MySQL rolls back a transaction](https://github.com/rails/rails/pull/60608)  
`TransactionAborted` is raised after MySQL rolls back on deadlock instead of silently autocommitting later writes.

[Reduce Action Cable broadcasting latency](https://github.com/rails/rails/pull/58703)  
The fastlane mode decodes/encodes once per identifier rather than once per message/client.

[Fixes to Active Record methods](https://github.com/rails/rails/pull/60851)  
A [bug](https://github.com/rails/rails/pull/60851) affected `find_each` when the relation eager-loaded a `has_one`.
`limit` and `offset` [were also fixed](https://github.com/rails/rails/pull/60853) when a model with a composite primary key eager-loads a collection;
`where.associated` and `where.missing` [were fixed](https://github.com/rails/rails/pull/60588) to match records, not rows.

_You can view the whole list of changes [here](https://github.com/rails/rails/compare/@%7B2026-12-11%7D...main@%7B2026-12-25%7D)._  
_We had [101 contributors](https://contributors.rubyonrails.org/contributors/in-time-window/20261211-20261225) to the Rails codebase these past two weeks!_

Until next time!  

_[Subscribe](https://world.hey.com/this.week.in.rails) to get these updates mailed to you._
