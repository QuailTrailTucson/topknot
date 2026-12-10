-- 016a_roofing_and_subs_enums (exported from the Supabase migration history)
-- New trade pack and a per-shop feature switch for subcontractor tracking.
alter type public.pack add value if not exists 'roofing';
alter type public.shop_feature add value if not exists 'subs';
