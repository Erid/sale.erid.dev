SET local check_function_bodies = off;

CREATE TABLE "public"."checkout_counts" (
  "visitor"  text                     NOT NULL,
  "hour"     timestamp with time zone NOT NULL,
  "requests" integer                  NOT NULL,
  CONSTRAINT "checkout_counts_pkey" PRIMARY KEY (visitor, hour)
);

ALTER TABLE "public"."checkout_counts"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."checkout_counts" FROM "anon", "authenticated";

CREATE OR REPLACE FUNCTION public.count_checkout (
  p_visitor text
)
  RETURNS boolean
  LANGUAGE plpgsql
  SET search_path TO ''
  AS $function$
declare
  v_hour     timestamptz := date_trunc('hour', now());
  v_requests integer;
begin
  -- Skips rows that another checkout is deleting, so that the two never wait for each other.
  delete from public.checkout_counts
  where (visitor, hour) in (
    select visitor, hour from public.checkout_counts
    where hour < v_hour
    for update skip locked
  );

  -- One statement, so that simultaneous checkouts can't both take the last place.
  insert into public.checkout_counts as counted (visitor, hour, requests)
  values (p_visitor, v_hour, 1)
  on conflict (visitor, hour) do update set requests = counted.requests + 1
  returning requests into v_requests;

  -- Generous, because phone networks put many buyers behind one address.
  return v_requests <= 20;
end;
$function$;

REVOKE ALL ON FUNCTION "public"."count_checkout"(text) FROM PUBLIC, "anon", "authenticated";

REVOKE ALL ON FUNCTION "public"."count_checkout"(text) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."count_checkout"(text) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."count_checkout"(text) TO "service_role";

REVOKE ALL ON TABLE "public"."checkout_counts" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."checkout_counts" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."checkout_counts" TO "service_role";
