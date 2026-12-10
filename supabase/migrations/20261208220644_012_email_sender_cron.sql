-- 012_email_sender_cron (exported from the Supabase migration history)
create extension if not exists pg_net;
select cron.schedule('topknot-send-emails', '*/5 * * * *', $$
  select net.http_post(
    url := 'https://ubchwomtburslefaxnqu.supabase.co/functions/v1/send-emails',
    headers := jsonb_build_object(
      'Authorization', 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InViY2h3b210YnVyc2xlZmF4bnF1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY3NTMzNTMsImV4cCI6MjExMjMyOTM1M30.LRGKGWICMNVwuOFWUUdW4GX86BgogliHjaqVL0WhY_M',
      'Content-Type', 'application/json'),
    body := '{}'::jsonb)
$$);
