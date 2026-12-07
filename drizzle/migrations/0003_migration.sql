-- Open access mode: every anonymous visitor becomes an admin (owner chose no sign-in).
CREATE OR REPLACE FUNCTION public.grant_admin_to_anonymous()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.is_anonymous THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin') ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.grant_admin_to_anonymous() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER on_anonymous_user_admin AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.grant_admin_to_anonymous();