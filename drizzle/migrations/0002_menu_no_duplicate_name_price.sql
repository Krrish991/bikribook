CREATE OR REPLACE FUNCTION public.menu_items_no_dup() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.menu_items m WHERE m.user_id = NEW.user_id AND m.id <> NEW.id
             AND lower(trim(m.name)) = lower(trim(NEW.name)) AND m.price = NEW.price) THEN
    RAISE EXCEPTION 'duplicate_menu_item' USING ERRCODE = '23505';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER menu_items_no_dup BEFORE INSERT OR UPDATE ON public.menu_items
FOR EACH ROW EXECUTE FUNCTION public.menu_items_no_dup();