---
layout: post
title: "This Year in Rails"
categories: news
author: Greg
og_image: assets/images/this-week-in-rails.png
published: true
date: 2026-12-31
---

Happy Holidays, this is Claudio, Emmanuel, Greg, Vipul, Wojciech, and Zzak, bringing you the summary of what happened with Rails in the past year. It was a busy year with over 5000 commits from more than 500 contributors! The Rails Foundation also released a [wrap up of 2026](https://rubyonrails.org/2026/12/21/2026-wrap-up-rails-foundation), and here are the most noteworthy changes that landed in Rails this year.

[Add Rails.app.revision](https://github.com/rails/rails/pull/56490)  
Add `Rails.app.revision` to provide a version identifier for error reporting, monitoring, cache keys, etc.

[Make jobs enqueued after transaction commit by default](https://github.com/rails/rails/pull/55788)  
This PR changes the default behavior of Active Job for jobs enqueued inside an Active Record transacation to be deferred until after the transaction commits. This can be controlled by the previously deprecated `config.active_job.enqueue_after_transaction_commit` config, which is now un-deprecated.

[Make ActiveStorage::Service responsible for checksums](https://github.com/rails/rails/pull/54468)  
S3, GCS, and Azure all support file integrity checksums beyond MD5, which cannot be used in FIPS-compliant environments. This PR moves checksum calculation to the storage service class, enabling support for additional algorithms like SHA256 for the S3 service, including direct uploads.

[Add `to_markdown` to Action Text, mirroring `to_plain_text`](https://github.com/rails/rails/pull/56858)   
Introduces `to_markdown` across the Action Text stack (`Content`, `Fragment`, `RichText`, `Attachment`), converting rich text HTML into Markdown with support for inline formatting, block elements, lists, links, tables, and more. The underlying `BottomUpReducer` has been extracted into its own class for reuse by both plain-text and markdown conversion.

[Add MySQL lock option and extend algorithm to column Data Definition Language (DDL) operations](https://github.com/rails/rails/pull/56972)  
This pull request adds:

- `lock:` option for MySQL `add_index`, `remove_index`, and ALTER TABLE column operations (`add_column`, `remove_column`, `change_column`, `rename_column`)
- `algorithm:` option support extended to ALTER TABLE column operations on MySQL
- `CommandRecorder#invert_rename_column` now preserves `algorithm:` and `lock:` options on rollback

MySQL supports `ALGORITHM = {DEFAULT|COPY|INPLACE|INSTANT}` and `LOCK = {DEFAULT|NONE|SHARED|EXCLUSIVE}` to control how DDL operations are performed, enabling online schema changes without blocking reads or writes.

```ruby
add_index    :users, :email, algorithm: :inplace, lock: :none
remove_index :users, :email, algorithm: :inplace, lock: :none
add_column    :users, :name, :string, algorithm: :instant, lock: :none
change_column :users, :name, :string, null: false, algorithm: :inplace, lock: :none
remove_column :users, :name, algorithm: :inplace, lock: :none
rename_column :users, :name, :full_name, algorithm: :inplace, lock: :none
```

[Query command for read-only database queries](https://github.com/rails/rails/pull/57156)  
Adds *rails query* — a read-only database query command with structured JSON output.

```bash
rails query "Account.where(plan: 'premium').limit(2)"
```

```json
{
  "columns": ["id", "name", "plan", "created_at"],
  "rows": [
    [1, "Acme", "premium", "2025-01-15T10:30:00Z"],
    [2, "Widgets Co", "premium", "2025-03-22T14:00:00Z"]
  ],
  "meta": {
    "row_count": 2,
    "query_time_ms": 4.2,
    "page": 1,
    "per_page": 100,
    "has_more": false,
    "sql": "SELECT \"accounts\".* FROM \"accounts\" WHERE \"accounts\".\"plan\" = 'premium' LIMIT 2"
  }
}
```

There are many more possibilities and additional subcommands available, such as *query schema*, *query models*, and *query explain*.

[Enable frozen string literal by default](https://github.com/rails/rails/pull/57252)  
New Rails apps now include a `config/bootsnap.rb` file that enables frozen string
literals. This only impacts the application code, not the dependencies.

It is also possible to enable it for dependencies to reduce allocations, but
some older gems may not yet be compatible. If you do attempt this an run into
incompatibilities please do report it on the gem's bug tracker.

Additionally, `.rubocop.yml` is configured to assume frozen string literals
are enabled, if you decide not to enable frozen string literals for your application,
make sure to update the rubocop configuration accordingly.

[Add ActiveJob::Attributes to persist data between steps](https://github.com/rails/rails/pull/57208)  
Active Job can now declare typed attributes that are serialized with the job and restored on resume, removing the need to override `serialize` and `deserialize`.

```ruby
class SubmitEnrollmentJob < ApplicationJob
  include ActiveJob::Continuable
  attribute :payment_token, :string
end
```

[Action Cable server adapterization](https://github.com/rails/rails/pull/50979)  
Extract low-level Action Cable server responsibilities into *ActionCable::Server* abstractions.
This refactoring separates socket handling, concurrency primitives, and other transport-specific behavior from application-level connections and channels. It makes Action Cable more flexible as a framework and opens the door to alternative server implementations without changing user-facing channel and connection code.

[Implement ActiveSupport::ProxyLogger](https://github.com/rails/rails/pull/57931)  
The proxy logger is a logger that forwards all received logs to another logger, but has its own independent severity level. This is useful when you want some library you have no control over to use the same logger as the rest of your application, but at a different severity level because it is logging too much:

```ruby
SomeLibrary.logger = ActiveSupport::ProxyLogger.new(Rails.logger, :error)
```

Almost all of the standard Logger interface is supported.

[Introduce ractorize!](https://github.com/rails/rails/pull/57825)  
Added *Rails::Application#ractorize!* method which prepares the application to be shared and then calls *Ractor.make_shareable* on it.

[Add support for the HTTP QUERY method](https://github.com/rails/rails/pull/57973)  
*QUERY* is a safe and idempotent HTTP method that conveys the query in the request content, making it suitable for queries too large or structured for a URL query string:

```ruby
# config/routes.rb
query "search", to: "search#index"
match "filter", to: "search#filter", via: :query

# request handling
request.query?                # => true
request.request_method_symbol # => :query

# integration tests
query "/search", params: { filters: { status: "active" } }, as: :json
```

[Add Herb as an HTML-aware ERB implementation](https://github.com/rails/rails/pull/58552)  
This pull request adds `ActionView::Template::Handlers::ERB::Herb`, a `::Herb::Engine` subclass that closely mirrors `ActionView::Template::Handlers::ERB::Erubi`. `Herb::Engine` is specifically built for HTML+ERB templates and is designed to be API-compatible with `Erubi::Engine`.
Herb parses HTML and ERB into a single syntax tree and uses Prism to parse the Ruby inside the ERB tags. Based on this parser, `Herb::Engine` is an HTML-aware ERB rendering engine that also understands the HTML semantics during template compilation, guaranteeing that templates cannot produce invalid Ruby and markup.

[Shuffle unordered Active Record query results in tests](https://github.com/rails/rails/pull/58548)  
A new configuration can shuffle results from most `SELECT` queries without an `ORDER BY`, making accidental order dependencies easier to catch in the test suite.

```ruby
config.active_record.shuffle_unordered_selects = true
```

[Active Record schema caches can now be dumped in JSON](https://github.com/rails/rails/pull/58769)  
Point `schema_cache_path` at a file ending in `.json` and Active Record dumps and loads the cache in JSON instead of YAML or Marshal. On a production app with 944 tables, JSON loaded about 22x faster than YAML.

[Default config.active_support.message_serializer to :json for 8.2](https://github.com/rails/rails/pull/59156)
With `config.load_defaults 8.2`, messages from `MessageVerifier` and `MessageEncryptor` no longer fall back to deserializing Marshal payloads. That covers signed IDs, signed GlobalIDs, Active Storage keys, and the rest. Apps on 7.1 through 8.1 keep `:json_allow_marshal`. Confirm nothing still arrives as Marshal via the `message_serializer_fallback.active_support` notification before you switch.

[Add config.zjit](https://github.com/rails/rails/pull/59183)  
Like `config.yjit`, this enables the JIT after boot so code that only runs while starting the app is not compiled. When ZJIT is available it takes precedence over YJIT, since only one JIT can be on.

```ruby
config.zjit = true
```

[Use native RENAME COLUMN for rename_column on SQLite](https://github.com/rails/rails/pull/59204)  
`rename_column` used to rebuild the table and copy index, check constraint, and virtual column SQL as written, so it failed when that SQL used the old column name. The rebuild also dropped triggers, broke foreign keys from other tables, and lost a string primary key. SQLite's own `ALTER TABLE ... RENAME COLUMN` updates all of those.

[Add bin/rails credentials:keys](https://github.com/rails/rails/pull/59772)  
Lists every key in the credentials file without the secrets. Paths use the same dot notation as `credentials:fetch`, so you can check what is set in production without revealing anything.

```bash
$ bin/rails credentials:keys --environment production
aws.access_key_id
aws.secret_access_key
secret_key_base
```

[Locate Action Text attachables in bulk](https://github.com/rails/rails/pull/58173)  
Rendering rich text with N attachments used to cost N queries, one SGID lookup each. Attachables, galleries included, are now located in bulk, one query per model class, and memoized per content instance. Saving a body with many attachments no longer re-renders the body once per attachment either.

[Add named lock strengths to lock, lock! and with_lock](https://github.com/rails/rails/pull/58260)  
Passing a symbol to `lock`, `lock!`, or `with_lock` now requests a named row-lock strength, resolved by the database adapter:
```ruby
Account.lock(:no_key_update).find(1)  # SELECT ... FOR NO KEY UPDATE
account.with_lock(:share) { ... }     # FOR SHARE / LOCK IN SHARE MODE
```
Supported strengths are `:update` (all adapters), `:share` (PostgreSQL and MySQL), and `:no_key_update` / `:key_share` (PostgreSQL). Passing an unsupported strength raises `ArgumentError`, whereas previously passing a symbol silently disabled locking. On PostgreSQL, `:no_key_update` gives the same writer-to-writer exclusion as `FOR UPDATE` without blocking `FOR KEY SHARE` foreign-key checks from child table inserts.

[Use identity columns for integer primary keys on PostgreSQL](https://github.com/rails/rails/pull/60116)  
Integer primary keys on PostgreSQL are now *GENERATED BY DEFAULT AS IDENTITY* instead of *serial* or *bigserial*. *identity: false* creates a bigint primary key that does not generate values, and *id: :bigserial* still creates a *bigserial*.

[Extend CSP DSL to support both Content-Security-Policy and Content-Security-Policy-Report-Only headers](https://github.com/rails/rails/pull/40525)
*content_security_policy_report_only* takes a block, so the report-only policy can differ from the enforced one. *true* and *false* behave as before, the same nonce is applied to both headers, and *csp_meta_tag* renders when only a report-only policy is set.

```ruby
config.content_security_policy_report_only do |policy|
  policy.script_src :self, :https
  policy.report_uri "/csp-violation-report-endpoint"
end
```

[Introduce executor deadlines](https://github.com/rails/rails/pull/59822)  
The idea is to set a timeout for the whole unit of work (request or job) via the executor, and then for all network clients to ensure they're never issuing a blocking operation with a timeout that would result in going over the deadline.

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

_You can view the whole list of changes [here](https://github.com/rails/rails/compare/@%7B2026-01-01%7D...main@%7B2026-12-31%7D)._
_We had [514 contributors](https://contributors.rubyonrails.org/contributors/in-time-window/20260101-20261231) to the Rails codebase this past year!_

Until next time!

_[Subscribe](https://world.hey.com/this.week.in.rails) to get these updates mailed to you._
