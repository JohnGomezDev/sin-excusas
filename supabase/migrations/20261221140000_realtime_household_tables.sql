-- 15: expose household-scoped tables to Supabase Realtime.
-- Realtime applies each table's RLS policies to postgres_changes events, so
-- members only receive changes for rows they are allowed to select.

do $$
declare
  table_name text;
  tables text[] := array[
    'households',
    'household_members',
    'tasks',
    'assignments',
    'occurrences',
    'swap_requests'
  ];
begin
  foreach table_name in array tables loop
    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = table_name
    ) then
      execute format('alter publication supabase_realtime add table public.%I', table_name);
    end if;

    -- Full old-row data lets filtered delete events and RLS checks see household_id.
    execute format('alter table public.%I replica identity full', table_name);
  end loop;
end;
$$;
