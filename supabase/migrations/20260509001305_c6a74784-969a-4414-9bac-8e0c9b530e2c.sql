-- Update handle_new_user to allow role selection at signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  selected_role app_role;
BEGIN
  INSERT INTO public.profiles (user_id, full_name, email)
  VALUES (NEW.id, NEW.raw_user_meta_data->>'full_name', NEW.email);

  selected_role := COALESCE(
    NULLIF(NEW.raw_user_meta_data->>'role', '')::app_role,
    'patient'::app_role
  );

  -- Only allow self-assigning patient or doctor (never admin) at signup
  IF selected_role = 'admin'::app_role THEN
    selected_role := 'patient'::app_role;
  END IF;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, selected_role);

  RETURN NEW;
END;
$function$;

-- Ensure trigger exists on auth.users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Allow doctors to look up a patient profile by email when creating a visit.
-- Already covered: "Doctors view all profiles" SELECT policy exists.

-- Helper: find patient user_id by email (security definer to read auth-linked profiles)
CREATE OR REPLACE FUNCTION public.find_patient_by_email(_email text)
RETURNS TABLE (user_id uuid, full_name text, email text)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.user_id, p.full_name, p.email
  FROM public.profiles p
  JOIN public.user_roles r ON r.user_id = p.user_id
  WHERE p.email = lower(trim(_email))
    AND r.role = 'patient'::app_role
  LIMIT 1;
$$;