alter table public.store_settings
add column if not exists logo_url text not null default '',
add column if not exists font_style text not null default 'modern' check(font_style in ('modern','classic','bold')),
add column if not exists card_columns integer not null default 2 check(card_columns in (1,2)),
add column if not exists button_radius integer not null default 9 check(button_radius between 0 and 30);