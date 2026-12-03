CREATE TABLE public.business_days (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_date date NOT NULL UNIQUE,
  opening_balance numeric(14,2) NOT NULL CHECK (opening_balance >= 0),
  total_sales numeric(14,2) NOT NULL DEFAULT 0,
  total_purchases numeric(14,2) NOT NULL DEFAULT 0,
  total_additions numeric(14,2) NOT NULL DEFAULT 0,
  total_deductions numeric(14,2) NOT NULL DEFAULT 0,
  closing_balance numeric(14,2) NOT NULL,
  sales_count integer NOT NULL DEFAULT 0,
  purchases_count integer NOT NULL DEFAULT 0,
  opened_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (closing_balance = opening_balance + total_sales - total_purchases + total_additions - total_deductions)
);
GRANT SELECT ON public.business_days TO authenticated;
GRANT ALL ON public.business_days TO service_role;
ALTER TABLE public.business_days ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in read days" ON public.business_days FOR SELECT TO authenticated USING (true);

CREATE TABLE public.transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid NOT NULL UNIQUE,
  business_day_id uuid NOT NULL REFERENCES public.business_days(id),
  transaction_type text NOT NULL CHECK (transaction_type IN ('sale','purchase')),
  product_name text NOT NULL CHECK (length(btrim(product_name)) BETWEEN 1 AND 200),
  weight_grams numeric(12,3) NOT NULL CHECK (weight_grams > 0),
  karat integer NOT NULL CHECK (karat BETWEEN 1 AND 24),
  amount numeric(14,2) NOT NULL CHECK (amount > 0),
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX transactions_day_idx ON public.transactions (business_day_id, created_at DESC);
GRANT SELECT ON public.transactions TO authenticated;
GRANT ALL ON public.transactions TO service_role;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in read transactions" ON public.transactions FOR SELECT TO authenticated USING (true);

CREATE TABLE public.safe_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid NOT NULL UNIQUE,
  business_day_id uuid NOT NULL REFERENCES public.business_days(id),
  movement_type text NOT NULL CHECK (movement_type IN ('opening','sale','purchase','manual_addition','manual_deduction')),
  amount numeric(14,2) NOT NULL CHECK (amount >= 0),
  balance_before numeric(14,2) NOT NULL,
  balance_after numeric(14,2) NOT NULL CHECK (balance_after >= 0),
  related_transaction_id uuid UNIQUE REFERENCES public.transactions(id),
  description text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX safe_tx_day_idx ON public.safe_transactions (business_day_id, created_at DESC);
GRANT SELECT ON public.safe_transactions TO authenticated;
GRANT ALL ON public.safe_transactions TO service_role;
ALTER TABLE public.safe_transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in read safe movements" ON public.safe_transactions FOR SELECT TO authenticated USING (true);

CREATE OR REPLACE FUNCTION public.shop_today() RETURNS date LANGUAGE sql STABLE AS $$
  SELECT (now() AT TIME ZONE 'Africa/Cairo')::date
$$;

CREATE OR REPLACE FUNCTION public.open_business_day(p_request_id uuid, p_opening numeric)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_day uuid; v_amt numeric(14,2);
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'غير مصرح'; END IF;
  IF p_opening IS NULL OR p_opening < 0 THEN RAISE EXCEPTION 'رصيد الافتتاح غير صالح'; END IF;
  v_amt := round(p_opening, 2);
  SELECT business_day_id INTO v_day FROM safe_transactions WHERE request_id = p_request_id;
  IF FOUND THEN RETURN v_day; END IF;
  INSERT INTO business_days (business_date, opening_balance, closing_balance, opened_by)
  VALUES (shop_today(), v_amt, v_amt, auth.uid())
  ON CONFLICT (business_date) DO NOTHING
  RETURNING id INTO v_day;
  IF v_day IS NULL THEN RAISE EXCEPTION 'تم فتح اليوم بالفعل'; END IF;
  INSERT INTO safe_transactions (request_id, business_day_id, movement_type, amount, balance_before, balance_after, description, created_by)
  VALUES (p_request_id, v_day, 'opening', v_amt, 0, v_amt, 'رصيد افتتاح اليوم', auth.uid());
  RETURN v_day;
END $$;

CREATE OR REPLACE FUNCTION public.record_gold_transaction(
  p_request_id uuid, p_type text, p_product text, p_weight numeric, p_karat integer, p_amount numeric)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE d business_days%ROWTYPE; v_tx uuid; v_amt numeric(14,2); v_after numeric(14,2);
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'غير مصرح'; END IF;
  IF p_type NOT IN ('sale','purchase') THEN RAISE EXCEPTION 'نوع العملية غير صالح'; END IF;
  IF p_amount IS NULL OR round(p_amount,2) <= 0 THEN RAISE EXCEPTION 'المبلغ غير صالح'; END IF;
  SELECT id INTO v_tx FROM transactions WHERE request_id = p_request_id;
  IF FOUND THEN RETURN v_tx; END IF;
  SELECT * INTO d FROM business_days WHERE business_date = shop_today() FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'يجب فتح اليوم وإدخال رصيد الافتتاح أولاً'; END IF;
  v_amt := round(p_amount, 2);
  v_after := CASE WHEN p_type = 'sale' THEN d.closing_balance + v_amt ELSE d.closing_balance - v_amt END;
  IF v_after < 0 THEN RAISE EXCEPTION 'رصيد الخزنة غير كافٍ'; END IF;
  INSERT INTO transactions (request_id, business_day_id, transaction_type, product_name, weight_grams, karat, amount, created_by)
  VALUES (p_request_id, d.id, p_type, btrim(p_product), p_weight, p_karat, v_amt, auth.uid())
  RETURNING id INTO v_tx;
  INSERT INTO safe_transactions (request_id, business_day_id, movement_type, amount, balance_before, balance_after, related_transaction_id, description, created_by)
  VALUES (p_request_id, d.id, p_type, v_amt, d.closing_balance, v_after, v_tx,
    (CASE WHEN p_type='sale' THEN 'بيع: ' ELSE 'شراء: ' END) || btrim(p_product), auth.uid());
  UPDATE business_days SET
    total_sales = total_sales + CASE WHEN p_type='sale' THEN v_amt ELSE 0 END,
    total_purchases = total_purchases + CASE WHEN p_type='purchase' THEN v_amt ELSE 0 END,
    sales_count = sales_count + CASE WHEN p_type='sale' THEN 1 ELSE 0 END,
    purchases_count = purchases_count + CASE WHEN p_type='purchase' THEN 1 ELSE 0 END,
    closing_balance = v_after, updated_at = now()
  WHERE id = d.id;
  RETURN v_tx;
END $$;

CREATE OR REPLACE FUNCTION public.record_manual_adjustment(
  p_request_id uuid, p_direction text, p_amount numeric, p_description text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE d business_days%ROWTYPE; v_id uuid; v_amt numeric(14,2); v_after numeric(14,2);
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'غير مصرح'; END IF;
  IF p_direction NOT IN ('addition','deduction') THEN RAISE EXCEPTION 'نوع الحركة غير صالح'; END IF;
  IF p_amount IS NULL OR round(p_amount,2) <= 0 THEN RAISE EXCEPTION 'المبلغ غير صالح'; END IF;
  IF p_description IS NULL OR length(btrim(p_description)) = 0 THEN RAISE EXCEPTION 'الوصف مطلوب'; END IF;
  SELECT id INTO v_id FROM safe_transactions WHERE request_id = p_request_id;
  IF FOUND THEN RETURN v_id; END IF;
  SELECT * INTO d FROM business_days WHERE business_date = shop_today() FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'يجب فتح اليوم وإدخال رصيد الافتتاح أولاً'; END IF;
  v_amt := round(p_amount, 2);
  v_after := CASE WHEN p_direction='addition' THEN d.closing_balance + v_amt ELSE d.closing_balance - v_amt END;
  IF v_after < 0 THEN RAISE EXCEPTION 'رصيد الخزنة غير كافٍ'; END IF;
  INSERT INTO safe_transactions (request_id, business_day_id, movement_type, amount, balance_before, balance_after, description, created_by)
  VALUES (p_request_id, d.id, CASE WHEN p_direction='addition' THEN 'manual_addition' ELSE 'manual_deduction' END,
    v_amt, d.closing_balance, v_after, btrim(p_description), auth.uid())
  RETURNING id INTO v_id;
  UPDATE business_days SET
    total_additions = total_additions + CASE WHEN p_direction='addition' THEN v_amt ELSE 0 END,
    total_deductions = total_deductions + CASE WHEN p_direction='deduction' THEN v_amt ELSE 0 END,
    closing_balance = v_after, updated_at = now()
  WHERE id = d.id;
  RETURN v_id;
END $$;

REVOKE EXECUTE ON FUNCTION public.open_business_day(uuid, numeric) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.record_gold_transaction(uuid, text, text, numeric, integer, numeric) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.record_manual_adjustment(uuid, text, numeric, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.open_business_day(uuid, numeric) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.record_gold_transaction(uuid, text, text, numeric, integer, numeric) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.record_manual_adjustment(uuid, text, numeric, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.shop_today() TO authenticated, service_role;