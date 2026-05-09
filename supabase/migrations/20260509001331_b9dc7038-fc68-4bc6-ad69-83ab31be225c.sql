REVOKE EXECUTE ON FUNCTION public.find_patient_by_email(text) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.find_patient_by_email(_email text)
RETURNS TABLE (user_id uuid, full_name text, email text)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'doctor'::app_role) THEN
    RAISE EXCEPTION 'Only doctors can look up patients';
  END IF;

  RETURN QUERY
  SELECT p.user_id, p.full_name, p.email
  FROM public.profiles p
  JOIN public.user_roles r ON r.user_id = p.user_id
  WHERE lower(p.email) = lower(trim(_email))
    AND r.role = 'patient'::app_role
  LIMIT 1;
END;
$$;

GRANT EXECUTE ON FUNCTION public.find_patient_by_email(text) TO authenticated;