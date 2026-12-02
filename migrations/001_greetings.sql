create table greetings (
  id bigint generated always as identity primary key,
  message text not null,
  created_at timestamptz not null default now()
);

insert into greetings (message) values ('Hello from production.');
