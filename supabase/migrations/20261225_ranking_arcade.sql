-- Ranking del día de «Vuelo de Papá Noel» y «Reno saltarín» (versión Nautia).
-- La tabla vive en el esquema privado: desde el navegador solo se usan las dos funciones públicas de abajo.
create table private.arcade_ranking (
  dia date not null,
  juego text not null check (juego in ('vuelo','reno')),
  clave text not null,                                   -- nombre sin tildes ni mayúsculas: una fila por nombre
  nombre text not null check (char_length(nombre) between 1 and 12),
  puntos int not null check (puntos > 0),
  logrado timestamptz not null default now(),            -- a igual puntaje, va primero quien lo hizo antes
  tocado timestamptz not null default now(),
  primary key (dia, juego, clave)
);
create index arcade_ranking_top on private.arcade_ranking (dia, juego, puntos desc, logrado);
create index arcade_ranking_tocado on private.arcade_ranking (tocado);
alter table private.arcade_ranking enable row level security;
revoke all on private.arcade_ranking from public, anon, authenticated;

-- Filtro básico: palabras sueltas y raíces que no aparecen dentro de nombres comunes.
create function private.arcade_nombre_feo(p text) returns boolean
language sql immutable set search_path = '' as $$
  with n as (select translate(p, '0134578@$', 'oieastbas') as t),
       v as (select t, regexp_replace(t, '[^a-zñ]', '', 'g') as junto from n)
  select t ~ '\m(put[aoi]s?|culos?|pene|verga|marica|chucha|pinga|teta|tetas|nazi|ctm|csm|ptm|hdp|cagon|cagona|zorra|perra|shit|sexo|porno|coño|polla)\M'
      or junto ~ '^(put[aoi]s?|culos?|pene|verga|marica|chucha|pinga|tetas?|nazi|ctm|csm|ptm|hdp|coño)$'
      or junto ~ '(mierda|conchatu|conchesu|conchasu|cabron|pendej|huevon|webon|weon|cojud|carajo|maricon|hijodep|hijadep|putamadre|fuck|bitch|hitler|violador|chupapi|rosquete|cachudo)'
  from v
$$;

create function private.arcade_top(p_juego text) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('nombre', nombre, 'puntos', puntos) order by puntos desc, logrado), '[]'::jsonb)
  from (select nombre, puntos, logrado from private.arcade_ranking
        where dia = (now() at time zone 'America/Lima')::date and juego = p_juego
        order by puntos desc, logrado limit 10) x
$$;

-- Los 10 mejores de hoy (día de Lima).
create function public.arcade_ranking(p_juego text) returns jsonb
language sql stable security definer set search_path = '' as $$ select private.arcade_top(p_juego) $$;

/*
 * Guarda un puntaje y devuelve { ok, puesto, mejor, top } o { ok:false, motivo }.
 * p_a y p_b son los datos de la partida: metros y bastones (reno) o regalos y dulces (vuelo). Con la duración permiten
 * descartar puntajes imposibles; no se guardan. El puntaje se calcula en el navegador, así que esto no impide trampas.
 */
create function public.arcade_guardar(p_juego text, p_nombre text, p_puntos int, p_a int, p_b int, p_segundos int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_dia date := (now() at time zone 'America/Lima')::date;
  v_nombre text := btrim(regexp_replace(regexp_replace(coalesce(p_nombre, ''), '[^[:alnum:]ÁÉÍÓÚÜÑáéíóúüñ ._-]', '', 'g'), '\s+', ' ', 'g'));
  v_clave text;
  v_mejor int; v_logrado timestamptz; v_puesto int; v_base int;
begin
  if p_juego is null or p_juego not in ('vuelo','reno') then return jsonb_build_object('ok', false, 'motivo', 'datos'); end if;
  v_nombre := btrim(left(v_nombre, 12));
  v_clave := translate(lower(v_nombre), 'áéíóúü', 'aeiouu');
  if v_clave !~ '[[:alnum:]]' then return jsonb_build_object('ok', false, 'motivo', 'vacio'); end if;
  if private.arcade_nombre_feo(v_clave) then return jsonb_build_object('ok', false, 'motivo', 'nombre'); end if;

  if p_puntos is null or p_a is null or p_b is null or p_segundos is null
     or p_puntos not between 1 and 500000 or p_a not between 0 and 100000 or p_b not between 0 and 10000 or p_segundos not between 1 and 3600
  then return jsonb_build_object('ok', false, 'motivo', 'datos'); end if;
  if p_juego = 'reno' then
    v_base := p_puntos - 50 * p_b;                       -- lo que viene de la distancia: 4 puntos por metro
    if v_base < 4 * p_a - 1 or v_base > 4 * p_a + 4 or p_a > 32 * p_segundos + 20 or p_b > 4 * p_segundos + 6
    then return jsonb_build_object('ok', false, 'motivo', 'datos'); end if;
  else
    if p_segundos > 1200 or p_a > p_segundos * 2.3 + 2 or p_b > p_segundos * 2.3 + 2
       or p_puntos > 300 * p_a + 100 * p_b + 50 * (p_segundos * 2.3 + 2)
    then return jsonb_build_object('ok', false, 'motivo', 'datos'); end if;
  end if;

  -- freno contra envíos en masa
  if (select count(*) from private.arcade_ranking where tocado > now() - interval '1 minute') >= 120
     or (select count(*) from private.arcade_ranking where dia = v_dia and juego = p_juego) >= 5000
  then return jsonb_build_object('ok', false, 'motivo', 'lleno'); end if;

  -- los rankings de hace más de 30 días ya no se muestran: se borran
  delete from private.arcade_ranking where dia < v_dia - 30;

  insert into private.arcade_ranking as r (dia, juego, clave, nombre, puntos) values (v_dia, p_juego, v_clave, v_nombre, p_puntos)
  on conflict (dia, juego, clave) do update set
    nombre = case when excluded.puntos > r.puntos then excluded.nombre else r.nombre end,
    logrado = case when excluded.puntos > r.puntos then now() else r.logrado end,
    puntos = greatest(r.puntos, excluded.puntos), tocado = now()
  returning puntos, logrado into v_mejor, v_logrado;

  select 1 + count(*) into v_puesto from private.arcade_ranking
  where dia = v_dia and juego = p_juego and (puntos > v_mejor or (puntos = v_mejor and logrado < v_logrado));
  return jsonb_build_object('ok', true, 'puesto', v_puesto, 'mejor', v_mejor, 'top', private.arcade_top(p_juego));
end $$;

revoke all on function private.arcade_nombre_feo(text), private.arcade_top(text) from public, anon, authenticated;
revoke all on function public.arcade_ranking(text), public.arcade_guardar(text, text, int, int, int, int) from public;
grant execute on function public.arcade_ranking(text), public.arcade_guardar(text, text, int, int, int, int) to anon, authenticated;

-- Para quitar un nombre a mano:
-- delete from private.arcade_ranking where dia = (now() at time zone 'America/Lima')::date and clave = '<nombre en minúsculas y sin tildes>';
