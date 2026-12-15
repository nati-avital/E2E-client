-- מחיקת החשבון של המשתמש המחובר, כולל כל הנתונים שלו (user_state נמחק יחד איתו).
-- לא הורץ עדיין על הפרויקט. להרצה ב-Supabase: SQL Editor.
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
