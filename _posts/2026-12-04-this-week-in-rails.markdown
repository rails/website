---
layout: post
title: "This Week in Rails: December 4, 2026"
categories: news
author: Greg
og_image: assets/images/this-week-in-rails.png
published: true
date: 2026-12-04
---


Hi, it's [Greg](https://greg.molnar.io). Let's explore this week's changes in the Rails codebase.

[Update the default Bun version to 1.4.5 for new applications](https://github.com/rails/rails/pull/60124)  
The fallback Bun version for new applications is updated from `1.0.1` to `1.4.5`, used for `ARG BUN_VERSION` in the generated `Dockerfile` and `bun-version` in `ci.yml` when Bun is not installed locally.

[Hide generator-only flags from _rails plugin new --help_](https://github.com/rails/rails/pull/60119)  
`PluginGenerator` inherits `--skip-namespace` and `--skip-collision-check` from `Rails::Generators::Base`, even though those flags only apply inside an existing app or engine. Both flags are now hidden from `rails plugin new --help`, matching `rails new --help`, while still being accepted for compatibility.

[Fix line filtering of tests with a method call on their first line](https://github.com/rails/rails/pull/60103)  
`bin/rails test FILE:LINE` ran no tests when pointing to a body line of a test whose opening line contained another method call, such as `test "parses #{format.upcase}" do`. Every line of the test selects it again.

[Fix reverting _t.change_default_ with _:from_ and _:to_](https://github.com/rails/rails/pull/60102)  
Reverting a migration that used `t.change_default` inside `change_table` raised `ActiveRecord::IrreversibleMigration` even when `:from` and `:to` were given. The same happened when passing `{ from: ..., to: ... }` as a positional hash to `change_column_default`, `change_column_comment`, or `change_table_comment`. All of these are reversible again.

[Reset the JS fallback when view formats change](https://github.com/rails/rails/pull/60097)  
Assigning `:js` to `LookupContext#formats=` enables an implicit HTML fallback, and that flag lingered across later format assignments, so a nested partial inside an XML template could render as HTML. Assigning new formats now recomputes and clears the fallback.

[Fix first(n) on ordered disable_joins association scopes](https://github.com/rails/rails/pull/60096)  
When an intermediate association determines the order on a scoped `disable_joins` association, Active Record sorts the loaded records in Ruby. Calling `first(n)` then called `limit` on that `Array` and raised `NoMethodError`. It now slices the array and returns up to `n` records in order.

[Fix Journey::Scanner lexing of literal _:_ and _*_](https://github.com/rails/rails/pull/60092)  
After a recent scanner optimization, bare `:` and `*` or ones followed by non-word characters (such as `"/foo:"`, `"/foo:-bar"`, or `"/*"`) were tokenized as `:SYMBOL` or `:STAR` instead of literals, and a trailing `:` raised a `TypeError`. The scanner now only emits `:SYMBOL` or `:STAR` when at least one word character follows.

[Call _from_node_ for Action Text attachables located in bulk](https://github.com/rails/rails/pull/60090)  
Bulk attachable loading skipped `ActionText::Attachable.from_node` for records found by the bulk query, bypassing application overrides of `Attachable.from_node` and `Attachment.from_node`. `Content#attachables` and attachment construction call `from_node` for every node again while still reusing the bulk-loaded records.

[Relax Action View's Prism version constraint](https://github.com/rails/rails/pull/60084)  
This change removes the version constraint on the `prism` dependency in Action View's gemspec to match Railties, allowing applications to use newer versions of Prism.

[Fix _interrupt_job_during_step_ with non-primitive cursors](https://github.com/rails/rails/pull/60082)  
`interrupt_job_during_step` only interrupted a job when `cursor:` was a primitive like an `Integer`, `String`, or `Array` of them, letting jobs with `Date`, `Time`, `Symbol`, `Hash`, or GlobalID cursors run to completion. It now works with any serializable cursor object again.

[Render the alt text of Action Text remote image attachments](https://github.com/rails/rails/pull/60077)  
Action Text rendered the `alt` attribute for Active Storage blob images, but dropped it for remote image attachments. Remote image `<action-text-attachment>` tags now render their `alt` text on the `<img>` tag too:
```html
<figure class="attachment attachment--preview">
  <img alt="A racecar on a track" src="https://example.com/racecar.jpg">
</figure>
```

[Fix scaffold _--model-name_ for a non-namespaced controller](https://github.com/rails/rails/pull/60061)  
Running `bin/rails generate scaffold_controller account --model-name=user` without a namespace produced broken code such as `redirect_to [, @user]` and `_users_path` because `controller_class_path` is empty. Empty namespaces are now skipped so it generates `@user` and `users_path`.

[Scrub the invalid parameter key before using it in the error](https://github.com/rails/rails/pull/60060)  
`ParamBuilder#store_nested_param` raises `InvalidParameterError` when a query string or form key is not valid UTF-8, and interpolating the raw key left the exception message itself with invalid encoding. The key is now scrubbed first, matching how invalid values and JSON keys are handled.

[Add the STI type condition after merging the scope when preloading](https://github.com/rails/rails/pull/60059)  
When preloading an STI association whose scope had its own condition on the inheritance column (for example `where.not(type: "SubSpecialComment")`), merging the scope removed the STI `type IN (...)` condition and raised `ActiveRecord::SubclassNotFound`. The preloader now applies the STI type condition after merging the association scope.

[Add the STI type conditions after merging the association scope](https://github.com/rails/rails/pull/60058)  
The same issue affected joining an STI association or loading a `has_many :through` chain where an intermediate STI association has a condition on the inheritance column. Type conditions are now added after merging the association scope so records from other STI classes are not returned.

[Fix the API scaffold controller _location_ with _--model-name_](https://github.com/rails/rails/pull/60055)  
Generating an API controller with a namespace and `--model-name`, like `bin/rails generate scaffold_controller admin/user --model-name=user --api`, omitted the namespace from `location:` in `create` and raised `NoMethodError` for `user_url`. It now generates `location: [:admin, @user]`, matching the non-API scaffold template.

[Make renderers added with _ActionController::Renderers.add_ callable from non-main Ractors](https://github.com/rails/rails/pull/60051)  
`ActionController::Renderers.add` defined renderer methods directly from the given block, which raised `RuntimeError` when called from a non-main Ractor after `Rails.application.ractorize!`. It now wraps the block with `ActiveSupport::Ractors.try_shareable_proc`, allowing built-in and custom renderers like `json:` and `turbo_stream:` to run in Ractors.

[Make exceptions middleware work with strict CSP](https://github.com/rails/rails/pull/60046)  
This pull request updates the development debug exception templates so they work under a strict Content Security Policy, such as when Turbo Drive renders an error page into a document that enforces CSP. Inline event handlers and `style` attributes are replaced with `data-*` listeners and CSS classes, nonces are added to `<script>` and `<style>` tags when a nonce generator is configured, and a `csp-nonce` meta tag is included for Turbo.

[Fix _remove_column_ ignoring _algorithm:_ and _lock:_ on MySQL](https://github.com/rails/rails/pull/60039)  
`remove_column` on MySQL dropped the `algorithm:` and `lock:` options instead of appending them to the `ALTER TABLE` statement. Both options are applied again:
```sql
ALTER TABLE `users` DROP COLUMN `name`, ALGORITHM = INPLACE, LOCK = NONE
```

[Fix _bin/rails credentials:keys_ showing a backtrace for an invalid key length](https://github.com/rails/rails/pull/60038)  
When `RAILS_MASTER_KEY` has an invalid length, `bin/rails credentials:keys` now prints a one-line error message and exits with status 1 instead of dumping a stack trace, matching the other `credentials:*` commands.

[Fix bind variables with _Arel.sql_ in _sanitize_sql_array_ and _find_by_sql_](https://github.com/rails/rails/pull/60035)  
Passing an `Arel.sql` literal with bind variables in an array, such as `Topic.find_by_sql([Arel.sql("SELECT * FROM topics WHERE id = ?"), 1])`, raised `ActiveRecord::PreparedStatementInvalid`. `sanitize_sql_array`, `find_by_sql`, `update_all`, and `count_by_sql` now handle `Arel.sql` statements with binds the same way `where` does.

[Don't modify the headers given to _follow_redirect!_](https://github.com/rails/rails/pull/60034)  
`follow_redirect!` wrote `HTTP_REFERER` directly into the `headers:` hash passed by the caller, raising `FrozenError` on a frozen hash and leaking the referer into subsequent requests if the hash was reused. The caller's hash is no longer mutated.

[Don't remove _:prompt_ from the options given to _select_tag_](https://github.com/rails/rails/pull/60033)  
`select_tag` deleted `:prompt` in place from the options hash passed to it, raising `FrozenError` on a frozen hash and dropping the prompt when reusing the hash across calls. It now leaves the given options hash untouched.

[Don't convert _last_modified_ to UTC in place in _http_cache_forever_](https://github.com/rails/rails/pull/60032)  
Passing a frozen `Time` to `http_cache_forever(last_modified: ...)` raised `FrozenError` because it converted the `Time` object to UTC in place. It now leaves the caller's `Time` unchanged, matching `fresh_when` and `stale?`.

[Find exclusion constraints by name alone when removing them](https://github.com/rails/rails/pull/60031)  
PostgreSQL normalizes the `where:` clause of an exclusion constraint when storing it, so `remove_exclusion_constraint` (or reverting an `add_exclusion_constraint` migration) failed to find the constraint when matching on its original options. Removal now looks up the exclusion constraint by name alone, matching check constraints.

[Fix callbacks raising on a frozen Array of _:if_ / _:unless_ conditions](https://github.com/rails/rails/pull/60030)  
Passing a frozen `Array` to `:if` or `:unless` on controller, model, or validation callbacks raised `FrozenError`. Callback registration no longer mutates the array passed in.

[Check the keys of JSON request parameters for valid encoding](https://github.com/rails/rails/pull/60028)  
JSON parameter parsing checked hash values for valid UTF-8 encoding, while leaving hash keys unchecked. Keys in JSON request bodies are now checked too, returning `400 Bad Request` on invalid UTF-8 just like query string and form keys.

[Fix collection options with a Proc for both _value_method_ and _selected_](https://github.com/rails/rails/pull/60014)  
`options_from_collection_for_select` and `collection_select` accepted a `Proc` for `value_method` and a `Proc` for `selected` or `disabled`, except when both were `Proc`s at the same time, which raised a `TypeError`. Passing `Proc`s for both works now.

[Fix _bin/rails notes_ raising on invalid bytes in a Ruby file's comment](https://github.com/rails/rails/pull/60012)  
`bin/rails notes` and `/rails/info/notes` raised `ArgumentError: invalid byte sequence in UTF-8` when a Ruby file comment contained non-UTF-8 bytes. Invalid bytes are now replaced when extracting annotations, matching non-Ruby files.

[Fix _receive_inbound_email_from_fixture_ raising when given a _status_](https://github.com/rails/rails/pull/60011)  
Action Mailbox's `receive_inbound_email_from_fixture` and `receive_inbound_email_from_source` test helpers didn't forward keyword arguments like `status:` to their `create_inbound_email_from_*` counterparts, raising `ArgumentError`. Both helpers now forward keyword arguments, matching `receive_inbound_email_from_mail`.

[Fix _row_count_ and _exception_ in _sql.active_record_ for async queries](https://github.com/rails/rails/pull/60010)  
Queries executed in the background with `load_async` reported `row_count: 0` in their `sql.active_record` notification payload and omitted `:exception` and `:exception_object` on failure. Async query notifications now include the same payload fields as foreground queries.

[Fix _Time.now(in:)_ raising inside _travel_to_](https://github.com/rails/rails/pull/60009)  
Calling `Time.now(in: zone)` inside `travel_to`, `travel`, or `freeze_time` raised `ArgumentError: wrong number of arguments`. The stubbed `Time.now` now accepts `in:` and returns the traveled time in the requested zone.

[Let Attachment.from_node pick attachables the bulk lookup didn't locate](https://github.com/rails/rails/pull/60006)  
When bulk-locating Action Text attachables, `ActionText::Content` fell back to `Attachable.from_node` before calling `Attachment.from_node`, so `Attachment.from_node` never received `nil` and custom overrides could no longer supply fallback attachables. Only records found by the bulk lookup are passed in now.

[Keep the job in the execution context while its errors are handled](https://github.com/rails/rails/pull/59953)  
`ExecutionContext.set(job: self)` in Active Job now wraps `perform_now` rather than `_perform_job`, so the current job stays in the execution context while `rescue_from` handlers run and is still cleared once `perform_now` finishes.

[Deprecate a blank _password:_ in _http_basic_authenticate_with_](https://github.com/rails/rails/pull/59929)  
Passing a blank `password:` to `http_basic_authenticate_with` or `http_basic_authenticate_or_request_with` is now deprecated and will raise an `ArgumentError` in Rails 8.3. A blank password, such as `ENV["PASSWORD"].to_s` when the variable is unset, lets any request with the configured username and an empty password authenticate:
```ruby
http_basic_authenticate_with name: "admin", password: ENV["PASSWORD"].to_s
# DEPRECATION WARNING: Passing a blank `password:` to `http_basic_authenticate_with` is deprecated ...
```

[Return a UTC time from _Time.rfc3339_ for the "-00:00" offset](https://github.com/rails/rails/pull/59923)  
Active Support's `Time.rfc3339` now returns a UTC `Time` for strings with the `"-00:00"` offset as well as `"Z"`, matching Ruby 4.1:
```ruby
Time.rfc3339("2026-08-07T10:00:00-00:00")
# Before: 2026-08-07 10:00:00 +0000 (utc? => false)
# After:  2026-08-07 10:00:00 UTC   (utc? => true)
```
`"+00:00"` still returns a `Time` with a fixed offset, as in Ruby.

[Fix _edit_polymorphic_path_ skipping an overridden _polymorphic_path_](https://github.com/rails/rails/pull/59909)  
Prefixed polymorphic URL helpers like `edit_polymorphic_path` and `new_polymorphic_url` bypassed `polymorphic_path` and `polymorphic_url`, ignoring overrides defined in helpers or controllers. All prefixed helpers delegate through `polymorphic_path` and `polymorphic_url` again.

[Raise MissingAttributeError when validating a column that was not selected](https://github.com/rails/rails/pull/59889)  
After a recent change to `read_attribute_for_validation`, validating an Active Record model loaded with `select` treated unselected columns as `nil` instead of raising `ActiveModel::MissingAttributeError`, causing presence validations to fail rather than flagging the missing column. Columns are read directly again so `MissingAttributeError` is raised, while non-column attributes keep the `nil` fallback.

[Don't drop the STI type condition when joining](https://github.com/rails/rails/pull/59884)  
`Reflection#join_scope` now preserves the STI type condition when merging an association scope during a join, matching lazy loading.

[Add _broadcast_ to _ActionCable::Connection::TestServer_](https://github.com/rails/rails/pull/59847)  
`ActionCable::Connection::TestServer#broadcast` now delegates to the underlying server, so `connection.broadcast` goes through the test adapter and works with `assert_broadcasts` and `assert_broadcast_on` in channel and connection tests.

[Make serialized attribute decorators Ractor-shareable](https://github.com/rails/rails/pull/59805)  
Active Record's `serialize` and `store` attribute decorators can now be shared across Ractors. When `unshareable_proc_action` is set, custom coders are also passed through `ActiveSupport::Ractors.try_make_shareable`, freezing them when `serialize` is called.

[Find SQLite tables by any ASCII case of their name in the schema readers](https://github.com/rails/rails/pull/59671)  
SQLite matches table names case-insensitively for ASCII characters, while the batched SQLite schema readers required an exact match, causing `columns`, `indexes`, and `foreign_keys` to fail when a model's `table_name` differed in case from `CREATE TABLE`. Unmatched names now fall back to an ASCII case-insensitive lookup, preferring temporary tables and views.

[Don't freeze serialized column defaults](https://github.com/rails/rails/pull/59662)  
Freezing model default attributes cast each default once at schema load, which broke serialized attributes whose coder doesn't round-trip the database default (for example, loading a `NOT NULL` `{}` JSONB default as `[]` and marking new records as changed). Models with `serialize` or `encrypts` wrapping a serialized type keep writable per-record defaults again.

[Preserve unsafe status in _SafeBuffer#encode_, _-@_, _dedup_, and _+@_](https://github.com/rails/rails/pull/59432)  
Mutating a `SafeBuffer` in place with methods like `gsub!` marks it as not `html_safe?`, yet calling `encode`, `-@`, `dedup`, or `+@` (on a frozen receiver) returned a buffer where `html_safe?` was `true` again, letting ERB render it unescaped. All four methods now preserve the unsafe flag.

[Make Symbol#to_s return the interned frozen String on Ruby < 4.1](https://github.com/rails/rails/pull/59369)  
`Symbol#to_s` now returns `Symbol#name`, the symbol's interned frozen `String`, on Rubies before 4.1, which made that change in Ruby itself ([Feature #22137](https://bugs.ruby-lang.org/issues/22137)). Mutating the returned `String` raises `FrozenError`; Ruby 3.4 and 4.0 already warned about it.

[Raise from _ractorize!_ unless eager loading is enabled](https://github.com/rails/rails/pull/59186)  
`Rails.application.ractorize!` relies on class state computed during eager loading, and calling it with `config.eager_load = false` previously succeeded at boot only to fail with a `FrozenError` on the first request in a Ractor. `ractorize!` now raises right away unless `config.eager_load` is enabled.

[Make fragment_cache_keys Ractor shareable](https://github.com/rails/rails/pull/59150)  
`fragment_cache_keys` is now frozen by default, and `fragment_cache_key` passes its blocks and values through `ActiveSupport::Ractors.try_shareable_proc` so controller fragment cache keys work across Ractors.

[Adds locals when rendering Action Text attachments](https://github.com/rails/rails/pull/58511)  
You can now pass locals when rendering Action Text content:
```erb
<%= render @post.body, turbo_frame: :_top %>
```
Attachment partials can then read them from `local_assigns`, and `to_editor_html` also sets `in_editor: true` by default:
```erb
<%# app/views/users/_user.html.erb %>
<%= link_to user.name, user, data: { turbo_frame: local_assigns[:turbo_frame] } %>
```

[Add named lock strengths to lock, lock! and with_lock](https://github.com/rails/rails/pull/58260)  
Passing a symbol to `lock`, `lock!`, or `with_lock` now requests a named row-lock strength, resolved by the database adapter:
```ruby
Account.lock(:no_key_update).find(1)  # SELECT ... FOR NO KEY UPDATE
account.with_lock(:share) { ... }     # FOR SHARE / LOCK IN SHARE MODE
```
Supported strengths are `:update` (all adapters), `:share` (PostgreSQL and MySQL), and `:no_key_update` / `:key_share` (PostgreSQL). Passing an unsupported strength raises `ArgumentError`, whereas previously passing a symbol silently disabled locking. On PostgreSQL, `:no_key_update` gives the same writer-to-writer exclusion as `FOR UPDATE` without blocking `FOR KEY SHARE` foreign-key checks from child table inserts.

[Raise a more descriptive error when file cannot be decrypted](https://github.com/rails/rails/pull/56735)  
This pull request introduces `ActiveSupport::EncryptedConfiguration::DecryptionError` so failed decryption of an encrypted configuration or credentials file tells you which file could not be decrypted, matching the error message from `bin/rails credentials`.

[Fix duplicate after_commit callback registration for destroy_async in class inheritance](https://github.com/rails/rails/pull/56612)  
When both a parent model and its subclass declared associations with `dependent: :destroy_async`, the `after_commit` callback was registered twice and enqueued duplicate `DestroyAssociationAsyncJob` jobs. Active Record now checks the full inheritance chain before registering the callback.

[Add _ActiveStorage::Blob#pdf?_](https://github.com/rails/rails/pull/49217)  
`ActiveStorage::Blob#pdf?` returns `true` when the blob's content type is `"application/pdf"` or a PDF-based file like Illustrator, matching existing helpers like `image?`, `audio?`, `video?`, and `text?`.

[Change form template to use button tag](https://github.com/rails/rails/pull/48711)  
The generated scaffold form template now renders a `<button>` tag instead of `<input type="submit">`. Because `<button>` allows child HTML elements, you can style loading states with CSS when Turbo disables the button on form submission.


_You can view the whole list of changes [here](https://github.com/rails/rails/compare/@%7B2026-11-27%7D...main@%7B2026-12-04%7D)._  
_We had [34 contributors](https://contributors.rubyonrails.org/contributors/in-time-window/20261127-20261204) to the Rails codebase this past week!_

Until next time!

_[Subscribe](https://world.hey.com/this.week.in.rails) to get these updates mailed to you._
