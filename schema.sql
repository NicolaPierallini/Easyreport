--
-- PostgreSQL database dump
--

\restrict Dbt2RYFUMDoYDRRo6WrckQK106YJDfxapKCUgdTK63129p9Mo3mhyhzXBKyJgtx

-- Dumped from database version 17.6
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: public; Type: SCHEMA; Schema: -; Owner: pg_database_owner
--

CREATE SCHEMA public;


ALTER SCHEMA public OWNER TO pg_database_owner;

--
-- Name: SCHEMA public; Type: COMMENT; Schema: -; Owner: pg_database_owner
--

COMMENT ON SCHEMA public IS 'standard public schema';


--
-- Name: closing_model_type; Type: TYPE; Schema: public; Owner: supabase_admin
--

CREATE TYPE public.closing_model_type AS ENUM (
    'AUTOMATIC_ADJUSTMENTS',
    'ALLOCATION_RULES'
);


ALTER TYPE public.closing_model_type OWNER TO supabase_admin;

--
-- Name: check_parent_is_not_posting(); Type: FUNCTION; Schema: public; Owner: supabase_admin
--

CREATE FUNCTION public.check_parent_is_not_posting() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
DECLARE
  child_count integer;
BEGIN
  SELECT COUNT(*) INTO child_count
  FROM public.chart_of_accounts
  WHERE parent_id = NEW.id;

  IF child_count > 0 AND NEW.is_posting = true THEN
    RAISE EXCEPTION 'Un conto con figli non può essere di movimento (is_posting = true)';
  END IF;

  RETURN NEW;
END;
$$;


ALTER FUNCTION public.check_parent_is_not_posting() OWNER TO supabase_admin;

--
-- Name: scenario_dimension_set_updated_at(); Type: FUNCTION; Schema: public; Owner: supabase_admin
--

CREATE FUNCTION public.scenario_dimension_set_updated_at() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;


ALTER FUNCTION public.scenario_dimension_set_updated_at() OWNER TO supabase_admin;

--
-- Name: trigger_set_timestamp(); Type: FUNCTION; Schema: public; Owner: supabase_admin
--

CREATE FUNCTION public.trigger_set_timestamp() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;


ALTER FUNCTION public.trigger_set_timestamp() OWNER TO supabase_admin;

--
-- Name: version_dimension_set_updated_at(); Type: FUNCTION; Schema: public; Owner: supabase_admin
--

CREATE FUNCTION public.version_dimension_set_updated_at() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;


ALTER FUNCTION public.version_dimension_set_updated_at() OWNER TO supabase_admin;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: chart_of_accounts; Type: TABLE; Schema: public; Owner: supabase_admin
--

CREATE TABLE public.chart_of_accounts (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    code text NOT NULL,
    name text NOT NULL,
    description text,
    parent_id uuid,
    account_type text NOT NULL,
    normal_sign text NOT NULL,
    report_group text,
    is_posting boolean DEFAULT true NOT NULL,
    is_calculated boolean DEFAULT false NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    sort_order integer,
    external_code text,
    note text,
    valid_from date,
    valid_to date,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    created_by text,
    updated_by text,
    CONSTRAINT chart_of_accounts_account_type_check CHECK ((account_type = ANY (ARRAY['BS'::text, 'PL'::text, 'STATISTICAL'::text, 'OFF_BALANCE'::text]))),
    CONSTRAINT chart_of_accounts_normal_sign_check CHECK ((normal_sign = ANY (ARRAY['DEBIT'::text, 'CREDIT'::text])))
);


ALTER TABLE public.chart_of_accounts OWNER TO supabase_admin;

--
-- Name: closing_automatic_adjustment_rules; Type: TABLE; Schema: public; Owner: supabase_admin
--

CREATE TABLE public.closing_automatic_adjustment_rules (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    closing_model_id uuid NOT NULL,
    rule_number integer NOT NULL,
    name text NOT NULL,
    description text,
    active boolean DEFAULT true NOT NULL,
    pov jsonb DEFAULT '{}'::jsonb NOT NULL,
    treatment_type text NOT NULL,
    subsystem_code text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    target_account_code text,
    target_account_id uuid,
    created_by text,
    updated_by text,
    CONSTRAINT closing_automatic_adjustment_rules_treatment_type_check CHECK ((treatment_type = ANY (ARRAY['IMPOSE_FROM_SUBSYSTEM'::text, 'IMPOSE_BUDGET'::text])))
);


ALTER TABLE public.closing_automatic_adjustment_rules OWNER TO supabase_admin;

--
-- Name: closing_models; Type: TABLE; Schema: public; Owner: supabase_admin
--

CREATE TABLE public.closing_models (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    code text NOT NULL,
    description text NOT NULL,
    model_type public.closing_model_type NOT NULL,
    last_modified timestamp with time zone DEFAULT now() NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    created_by text,
    updated_by text
);


ALTER TABLE public.closing_models OWNER TO supabase_admin;

--
-- Name: cost_centers; Type: TABLE; Schema: public; Owner: supabase_admin
--

CREATE TABLE public.cost_centers (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    code text NOT NULL,
    name text NOT NULL,
    description text,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    created_by text,
    updated_by text
);


ALTER TABLE public.cost_centers OWNER TO supabase_admin;

--
-- Name: currency_dimension; Type: TABLE; Schema: public; Owner: supabase_admin
--

CREATE TABLE public.currency_dimension (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    code character(3) NOT NULL,
    name text NOT NULL,
    is_group_currency boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    created_by text,
    updated_at timestamp with time zone,
    updated_by text
);


ALTER TABLE public.currency_dimension OWNER TO supabase_admin;

--
-- Name: dim_period; Type: TABLE; Schema: public; Owner: supabase_admin
--

CREATE TABLE public.dim_period (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    code text NOT NULL,
    name text NOT NULL,
    description text,
    is_active boolean DEFAULT true NOT NULL,
    fiscal_year integer NOT NULL,
    calendar_year integer,
    start_date date NOT NULL,
    end_date date NOT NULL,
    day_count integer,
    grain text NOT NULL,
    period_number_in_year integer,
    level_order integer NOT NULL,
    is_leaf boolean DEFAULT true NOT NULL,
    parent_id uuid,
    root_year_id uuid,
    hierarchy_path text,
    sort_order integer,
    calendar_type text,
    granularity_profile_code text,
    is_open_for_data_entry boolean DEFAULT true NOT NULL,
    is_open_for_adjustments boolean DEFAULT true NOT NULL,
    is_locked_structure boolean DEFAULT false NOT NULL,
    generated_by text,
    generation_params_json jsonb,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    created_by text,
    updated_by text
);


ALTER TABLE public.dim_period OWNER TO supabase_admin;

--
-- Name: dimension_hierarchies; Type: TABLE; Schema: public; Owner: supabase_admin
--

CREATE TABLE public.dimension_hierarchies (
    id text NOT NULL,
    name text NOT NULL,
    description text,
    is_default boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    dimension_type text DEFAULT 'ACCOUNT'::text NOT NULL,
    created_by text,
    updated_by text,
    CONSTRAINT account_hierarchies_dimension_type_check CHECK ((dimension_type = ANY (ARRAY['ACCOUNT'::text, 'COST_CENTER'::text, 'DIVISION'::text, 'LEGAL_ENTITY'::text])))
);


ALTER TABLE public.dimension_hierarchies OWNER TO supabase_admin;

--
-- Name: dimension_hierarchy_nodes; Type: TABLE; Schema: public; Owner: supabase_admin
--

CREATE TABLE public.dimension_hierarchy_nodes (
    node_id text NOT NULL,
    hierarchy_id text NOT NULL,
    parent_node_id text,
    "order" integer DEFAULT 0 NOT NULL,
    node_type text NOT NULL,
    code text NOT NULL,
    name text NOT NULL,
    account_code text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    created_by text,
    updated_by text,
    CONSTRAINT account_hierarchy_nodes_node_type_check CHECK ((node_type = ANY (ARRAY['NODE'::text, 'ACCOUNT'::text])))
);


ALTER TABLE public.dimension_hierarchy_nodes OWNER TO supabase_admin;

--
-- Name: divisions; Type: TABLE; Schema: public; Owner: supabase_admin
--

CREATE TABLE public.divisions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    code text NOT NULL,
    name text NOT NULL,
    description text,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    created_by text,
    updated_by text
);


ALTER TABLE public.divisions OWNER TO supabase_admin;

--
-- Name: fact_financial_data; Type: TABLE; Schema: public; Owner: supabase_admin
--

CREATE TABLE public.fact_financial_data (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    legal_entity_id uuid NOT NULL,
    account_id uuid NOT NULL,
    cost_center_id uuid,
    division_id uuid,
    scenario_id uuid NOT NULL,
    version_id uuid NOT NULL,
    period_id uuid NOT NULL,
    currency_id uuid NOT NULL,
    posting_layer text DEFAULT 'INPUT'::text NOT NULL,
    document_type text DEFAULT 'Original Amount'::text NOT NULL,
    data_source text,
    rule_id uuid,
    amount_lc numeric(18,2) DEFAULT 0 NOT NULL,
    amount_gc numeric(18,2) DEFAULT 0 NOT NULL,
    quantity numeric(18,4),
    is_locked boolean DEFAULT false NOT NULL,
    is_manual boolean DEFAULT false NOT NULL,
    comment text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    created_by text,
    updated_at timestamp with time zone,
    updated_by text
);


ALTER TABLE public.fact_financial_data OWNER TO supabase_admin;

--
-- Name: legal_entities; Type: TABLE; Schema: public; Owner: supabase_admin
--

CREATE TABLE public.legal_entities (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    code text NOT NULL,
    name text NOT NULL,
    legal_name text,
    description text,
    country_code character(2) NOT NULL,
    currency_code character(3) NOT NULL,
    entity_type text DEFAULT 'OPERATING'::text NOT NULL,
    legal_form text,
    tax_id text,
    registration_number text,
    consolidation_method text DEFAULT 'FULL'::text NOT NULL,
    ownership_percentage numeric(5,2) DEFAULT 100.00 NOT NULL,
    parent_legal_entity_code text,
    primary_gaap text DEFAULT 'IFRS'::text NOT NULL,
    incorporation_date date,
    deactivation_date date,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    created_by text,
    updated_by text,
    CONSTRAINT legal_entities_consolidation_method_chk CHECK ((consolidation_method = ANY (ARRAY['FULL'::text, 'PROPORTIONATE'::text, 'EQUITY'::text, 'NONE'::text]))),
    CONSTRAINT legal_entities_country_code_chk CHECK ((char_length(country_code) = 2)),
    CONSTRAINT legal_entities_currency_code_chk CHECK ((char_length(currency_code) = 3)),
    CONSTRAINT legal_entities_entity_type_chk CHECK ((entity_type = ANY (ARRAY['HOLDING'::text, 'OPERATING'::text, 'BRANCH'::text, 'SPV'::text, 'JV'::text]))),
    CONSTRAINT legal_entities_ownership_pct_chk CHECK (((ownership_percentage >= (0)::numeric) AND (ownership_percentage <= (100)::numeric))),
    CONSTRAINT legal_entities_primary_gaap_chk CHECK ((primary_gaap = ANY (ARRAY['IFRS'::text, 'LOCAL_GAAP'::text, 'US_GAAP'::text, 'OTHER'::text])))
);


ALTER TABLE public.legal_entities OWNER TO supabase_admin;

--
-- Name: scenario_dimension; Type: TABLE; Schema: public; Owner: supabase_admin
--

CREATE TABLE public.scenario_dimension (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    code text NOT NULL,
    name text NOT NULL,
    description text,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    created_by text,
    updated_by text
);


ALTER TABLE public.scenario_dimension OWNER TO supabase_admin;

--
-- Name: version_dimension; Type: TABLE; Schema: public; Owner: supabase_admin
--

CREATE TABLE public.version_dimension (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    code text NOT NULL,
    name text NOT NULL,
    description text,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    created_by text,
    updated_by text
);


ALTER TABLE public.version_dimension OWNER TO supabase_admin;

--
-- Name: fact_financial_data_vw; Type: VIEW; Schema: public; Owner: supabase_admin
--

CREATE VIEW public.fact_financial_data_vw AS
 SELECT f.id AS fact_id,
    le.code AS legal_entity_code,
    le.name AS legal_entity_name,
    acc.code AS account_code,
    acc.name AS account_name,
    cc.code AS cost_center_code,
    cc.name AS cost_center_name,
    d.code AS division_code,
    d.name AS division_name,
    sc.code AS scenario_code,
    sc.name AS scenario_name,
    ver.code AS version_code,
    ver.name AS version_name,
    p.code AS period_code,
    p.name AS period_name,
    p.fiscal_year,
    p.period_number_in_year,
    cur.code AS currency_code,
    cur.name AS currency_name,
    f.posting_layer,
    f.document_type,
    f.data_source,
    f.rule_id,
    f.amount_lc,
    f.amount_gc,
    f.quantity,
    f.is_locked,
    f.is_manual,
    f.comment,
    f.created_at,
    f.created_by,
    f.updated_at,
    f.updated_by
   FROM ((((((((public.fact_financial_data f
     JOIN public.legal_entities le ON ((le.id = f.legal_entity_id)))
     JOIN public.chart_of_accounts acc ON ((acc.id = f.account_id)))
     LEFT JOIN public.cost_centers cc ON ((cc.id = f.cost_center_id)))
     LEFT JOIN public.divisions d ON ((d.id = f.division_id)))
     JOIN public.scenario_dimension sc ON ((sc.id = f.scenario_id)))
     JOIN public.version_dimension ver ON ((ver.id = f.version_id)))
     JOIN public.dim_period p ON ((p.id = f.period_id)))
     JOIN public.currency_dimension cur ON ((cur.id = f.currency_id)));


ALTER VIEW public.fact_financial_data_vw OWNER TO supabase_admin;

--
-- Name: report_rows; Type: TABLE; Schema: public; Owner: supabase_admin
--

CREATE TABLE public.report_rows (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    report_type text NOT NULL,
    layout_code text NOT NULL,
    row_code text NOT NULL,
    label text NOT NULL,
    order_index integer NOT NULL,
    level integer DEFAULT 0 NOT NULL,
    is_subtotal boolean DEFAULT false NOT NULL,
    invert_sign boolean DEFAULT false NOT NULL,
    account_hierarchy_id text,
    account_hierarchy_node_id text,
    account_code_filter text[],
    row_type text DEFAULT 'SIMPLE'::text NOT NULL,
    formula_expression text,
    created_by text,
    updated_by text,
    CONSTRAINT report_rows_row_type_check CHECK ((row_type = ANY (ARRAY['SIMPLE'::text, 'SUBTOTAL'::text, 'FORMULA'::text])))
);


ALTER TABLE public.report_rows OWNER TO supabase_admin;

--
-- Name: vw_fact_financial_data; Type: VIEW; Schema: public; Owner: supabase_admin
--

CREATE VIEW public.vw_fact_financial_data AS
 SELECT f.id AS fact_id,
    le.code AS legal_entity_code,
    le.name AS legal_entity_name,
    acc.code AS account_code,
    acc.name AS account_name,
    cc.code AS cost_center_code,
    cc.name AS cost_center_name,
    d.code AS division_code,
    d.name AS division_name,
    sc.code AS scenario_code,
    sc.name AS scenario_name,
    ver.code AS version_code,
    ver.name AS version_name,
    p.code AS period_code,
    p.name AS period_name,
    cur.code AS currency_code,
    cur.name AS currency_name,
    f.posting_layer,
    f.document_type,
    f.data_source,
    f.rule_id,
    f.amount_lc,
    f.amount_gc,
    f.quantity,
    f.is_locked,
    f.is_manual,
    f.comment,
    f.created_at,
    f.created_by,
    f.updated_at,
    f.updated_by
   FROM ((((((((public.fact_financial_data f
     JOIN public.legal_entities le ON ((le.id = f.legal_entity_id)))
     JOIN public.chart_of_accounts acc ON ((acc.id = f.account_id)))
     LEFT JOIN public.cost_centers cc ON ((cc.id = f.cost_center_id)))
     LEFT JOIN public.divisions d ON ((d.id = f.division_id)))
     JOIN public.scenario_dimension sc ON ((sc.id = f.scenario_id)))
     JOIN public.version_dimension ver ON ((ver.id = f.version_id)))
     JOIN public.dim_period p ON ((p.id = f.period_id)))
     JOIN public.currency_dimension cur ON ((cur.id = f.currency_id)));


ALTER VIEW public.vw_fact_financial_data OWNER TO supabase_admin;

--
-- Name: vw_crosstab_prova; Type: VIEW; Schema: public; Owner: supabase_admin
--

CREATE VIEW public.vw_crosstab_prova AS
 WITH generated AS (
         SELECT ( SELECT string_agg((quote_ident(x.period_code) || ' NUMERIC'::text), ', '::text) AS string_agg
                   FROM ( SELECT DISTINCT vw_fact_financial_data.period_code
                           FROM public.vw_fact_financial_data
                          ORDER BY vw_fact_financial_data.period_code) x) AS cols
        )
 SELECT format('SELECT *
     FROM crosstab(
         ''SELECT account_name,
                  period_code,
                  sum(amount_gc) as amount_gc
           FROM vw_fact_financial_data
           GROUP BY account_name, period_code
           ORDER BY account_name, period_code ''
     ) AS ct(account_name TEXT, %s);'::text, cols) AS generated_query
   FROM generated;


ALTER VIEW public.vw_crosstab_prova OWNER TO supabase_admin;

--
-- Name: vw_testo_view; Type: VIEW; Schema: public; Owner: supabase_admin
--

CREATE VIEW public.vw_testo_view AS
 SELECT definition
   FROM pg_views
  WHERE (viewname = 'vw_crosstab_prova'::name);


ALTER VIEW public.vw_testo_view OWNER TO supabase_admin;

--
-- Name: dimension_hierarchies account_hierarchies_pkey; Type: CONSTRAINT; Schema: public; Owner: supabase_admin
--

ALTER TABLE ONLY public.dimension_hierarchies
    ADD CONSTRAINT account_hierarchies_pkey PRIMARY KEY (id);


--
-- Name: dimension_hierarchy_nodes account_hierarchy_nodes_pkey; Type: CONSTRAINT; Schema: public; Owner: supabase_admin
--

ALTER TABLE ONLY public.dimension_hierarchy_nodes
    ADD CONSTRAINT account_hierarchy_nodes_pkey PRIMARY KEY (node_id);


--
-- Name: chart_of_accounts chart_of_accounts_code_key; Type: CONSTRAINT; Schema: public; Owner: supabase_admin
--

ALTER TABLE ONLY public.chart_of_accounts
    ADD CONSTRAINT chart_of_accounts_code_key UNIQUE (code);


--
-- Name: chart_of_accounts chart_of_accounts_pkey; Type: CONSTRAINT; Schema: public; Owner: supabase_admin
--

ALTER TABLE ONLY public.chart_of_accounts
    ADD CONSTRAINT chart_of_accounts_pkey PRIMARY KEY (id);


--
-- Name: closing_automatic_adjustment_rules closing_automatic_adjustment_rules_pkey; Type: CONSTRAINT; Schema: public; Owner: supabase_admin
--

ALTER TABLE ONLY public.closing_automatic_adjustment_rules
    ADD CONSTRAINT closing_automatic_adjustment_rules_pkey PRIMARY KEY (id);


--
-- Name: closing_automatic_adjustment_rules closing_automatic_adjustment_rules_unique_number; Type: CONSTRAINT; Schema: public; Owner: supabase_admin
--

ALTER TABLE ONLY public.closing_automatic_adjustment_rules
    ADD CONSTRAINT closing_automatic_adjustment_rules_unique_number UNIQUE (closing_model_id, rule_number);


--
-- Name: closing_models closing_models_code_key; Type: CONSTRAINT; Schema: public; Owner: supabase_admin
--

ALTER TABLE ONLY public.closing_models
    ADD CONSTRAINT closing_models_code_key UNIQUE (code);


--
-- Name: closing_models closing_models_pkey; Type: CONSTRAINT; Schema: public; Owner: supabase_admin
--

ALTER TABLE ONLY public.closing_models
    ADD CONSTRAINT closing_models_pkey PRIMARY KEY (id);


--
-- Name: cost_centers cost_centers_code_key; Type: CONSTRAINT; Schema: public; Owner: supabase_admin
--

ALTER TABLE ONLY public.cost_centers
    ADD CONSTRAINT cost_centers_code_key UNIQUE (code);


--
-- Name: cost_centers cost_centers_pkey; Type: CONSTRAINT; Schema: public; Owner: supabase_admin
--

ALTER TABLE ONLY public.cost_centers
    ADD CONSTRAINT cost_centers_pkey PRIMARY KEY (id);


--
-- Name: currency_dimension currency_dimension_code_key; Type: CONSTRAINT; Schema: public; Owner: supabase_admin
--

ALTER TABLE ONLY public.currency_dimension
    ADD CONSTRAINT currency_dimension_code_key UNIQUE (code);


--
-- Name: currency_dimension currency_dimension_pkey; Type: CONSTRAINT; Schema: public; Owner: supabase_admin
--

ALTER TABLE ONLY public.currency_dimension
    ADD CONSTRAINT currency_dimension_pkey PRIMARY KEY (id);


--
-- Name: dim_period dim_period_code_key; Type: CONSTRAINT; Schema: public; Owner: supabase_admin
--

ALTER TABLE ONLY public.dim_period
    ADD CONSTRAINT dim_period_code_key UNIQUE (code);


--
-- Name: dim_period dim_period_pkey; Type: CONSTRAINT; Schema: public; Owner: supabase_admin
--

ALTER TABLE ONLY public.dim_period
    ADD CONSTRAINT dim_period_pkey PRIMARY KEY (id);


--
-- Name: divisions divisions_code_key; Type: CONSTRAINT; Schema: public; Owner: supabase_admin
--

ALTER TABLE ONLY public.divisions
    ADD CONSTRAINT divisions_code_key UNIQUE (code);


--
-- Name: divisions divisions_pkey; Type: CONSTRAINT; Schema: public; Owner: supabase_admin
--

ALTER TABLE ONLY public.divisions
    ADD CONSTRAINT divisions_pkey PRIMARY KEY (id);


--
-- Name: fact_financial_data fact_financial_data_pkey; Type: CONSTRAINT; Schema: public; Owner: supabase_admin
--

ALTER TABLE ONLY public.fact_financial_data
    ADD CONSTRAINT fact_financial_data_pkey PRIMARY KEY (id);


--
-- Name: fact_financial_data fact_financial_data_unique_grain; Type: CONSTRAINT; Schema: public; Owner: supabase_admin
--

ALTER TABLE ONLY public.fact_financial_data
    ADD CONSTRAINT fact_financial_data_unique_grain UNIQUE (legal_entity_id, account_id, cost_center_id, division_id, scenario_id, version_id, period_id, currency_id, posting_layer, document_type);


--
-- Name: legal_entities legal_entities_code_key; Type: CONSTRAINT; Schema: public; Owner: supabase_admin
--

ALTER TABLE ONLY public.legal_entities
    ADD CONSTRAINT legal_entities_code_key UNIQUE (code);


--
-- Name: legal_entities legal_entities_pkey; Type: CONSTRAINT; Schema: public; Owner: supabase_admin
--

ALTER TABLE ONLY public.legal_entities
    ADD CONSTRAINT legal_entities_pkey PRIMARY KEY (id);


--
-- Name: report_rows report_rows_pkey; Type: CONSTRAINT; Schema: public; Owner: supabase_admin
--

ALTER TABLE ONLY public.report_rows
    ADD CONSTRAINT report_rows_pkey PRIMARY KEY (id);


--
-- Name: scenario_dimension scenario_dimension_code_key; Type: CONSTRAINT; Schema: public; Owner: supabase_admin
--

ALTER TABLE ONLY public.scenario_dimension
    ADD CONSTRAINT scenario_dimension_code_key UNIQUE (code);


--
-- Name: scenario_dimension scenario_dimension_pkey; Type: CONSTRAINT; Schema: public; Owner: supabase_admin
--

ALTER TABLE ONLY public.scenario_dimension
    ADD CONSTRAINT scenario_dimension_pkey PRIMARY KEY (id);


--
-- Name: version_dimension version_dimension_code_key; Type: CONSTRAINT; Schema: public; Owner: supabase_admin
--

ALTER TABLE ONLY public.version_dimension
    ADD CONSTRAINT version_dimension_code_key UNIQUE (code);


--
-- Name: version_dimension version_dimension_pkey; Type: CONSTRAINT; Schema: public; Owner: supabase_admin
--

ALTER TABLE ONLY public.version_dimension
    ADD CONSTRAINT version_dimension_pkey PRIMARY KEY (id);


--
-- Name: account_hierarchy_nodes_unq_hierarchy_account; Type: INDEX; Schema: public; Owner: supabase_admin
--

CREATE UNIQUE INDEX account_hierarchy_nodes_unq_hierarchy_account ON public.dimension_hierarchy_nodes USING btree (hierarchy_id, account_code) WHERE (account_code IS NOT NULL);


--
-- Name: chart_of_accounts_parent_id_idx; Type: INDEX; Schema: public; Owner: supabase_admin
--

CREATE INDEX chart_of_accounts_parent_id_idx ON public.chart_of_accounts USING btree (parent_id);


--
-- Name: fact_fin_data_account_idx; Type: INDEX; Schema: public; Owner: supabase_admin
--

CREATE INDEX fact_fin_data_account_idx ON public.fact_financial_data USING btree (account_id);


--
-- Name: fact_fin_data_cost_center_idx; Type: INDEX; Schema: public; Owner: supabase_admin
--

CREATE INDEX fact_fin_data_cost_center_idx ON public.fact_financial_data USING btree (cost_center_id);


--
-- Name: fact_fin_data_legal_entity_idx; Type: INDEX; Schema: public; Owner: supabase_admin
--

CREATE INDEX fact_fin_data_legal_entity_idx ON public.fact_financial_data USING btree (legal_entity_id);


--
-- Name: fact_fin_data_scenario_version_period_idx; Type: INDEX; Schema: public; Owner: supabase_admin
--

CREATE INDEX fact_fin_data_scenario_version_period_idx ON public.fact_financial_data USING btree (scenario_id, version_id, period_id);


--
-- Name: idx_closing_auto_adj_rules_model_order; Type: INDEX; Schema: public; Owner: supabase_admin
--

CREATE INDEX idx_closing_auto_adj_rules_model_order ON public.closing_automatic_adjustment_rules USING btree (closing_model_id, rule_number);


--
-- Name: idx_cost_centers_code; Type: INDEX; Schema: public; Owner: supabase_admin
--

CREATE INDEX idx_cost_centers_code ON public.cost_centers USING btree (code);


--
-- Name: idx_dim_period_fiscal_year; Type: INDEX; Schema: public; Owner: supabase_admin
--

CREATE INDEX idx_dim_period_fiscal_year ON public.dim_period USING btree (fiscal_year);


--
-- Name: idx_dim_period_grain; Type: INDEX; Schema: public; Owner: supabase_admin
--

CREATE INDEX idx_dim_period_grain ON public.dim_period USING btree (grain);


--
-- Name: idx_dim_period_parent; Type: INDEX; Schema: public; Owner: supabase_admin
--

CREATE INDEX idx_dim_period_parent ON public.dim_period USING btree (parent_id);


--
-- Name: idx_dim_period_root_year; Type: INDEX; Schema: public; Owner: supabase_admin
--

CREATE INDEX idx_dim_period_root_year ON public.dim_period USING btree (root_year_id);


--
-- Name: idx_divisions_code; Type: INDEX; Schema: public; Owner: supabase_admin
--

CREATE INDEX idx_divisions_code ON public.divisions USING btree (code);


--
-- Name: idx_legal_entities_active; Type: INDEX; Schema: public; Owner: supabase_admin
--

CREATE INDEX idx_legal_entities_active ON public.legal_entities USING btree (is_active);


--
-- Name: idx_legal_entities_code; Type: INDEX; Schema: public; Owner: supabase_admin
--

CREATE INDEX idx_legal_entities_code ON public.legal_entities USING btree (code);


--
-- Name: idx_legal_entities_country; Type: INDEX; Schema: public; Owner: supabase_admin
--

CREATE INDEX idx_legal_entities_country ON public.legal_entities USING btree (country_code);


--
-- Name: idx_legal_entities_parent_code; Type: INDEX; Schema: public; Owner: supabase_admin
--

CREATE INDEX idx_legal_entities_parent_code ON public.legal_entities USING btree (parent_legal_entity_code);


--
-- Name: uix_report_rows; Type: INDEX; Schema: public; Owner: supabase_admin
--

CREATE UNIQUE INDEX uix_report_rows ON public.report_rows USING btree (report_type, layout_code, row_code);


--
-- Name: chart_of_accounts set_timestamp_accounts; Type: TRIGGER; Schema: public; Owner: supabase_admin
--

CREATE TRIGGER set_timestamp_accounts BEFORE UPDATE ON public.chart_of_accounts FOR EACH ROW EXECUTE FUNCTION public.trigger_set_timestamp();


--
-- Name: chart_of_accounts trg_check_parent_not_posting; Type: TRIGGER; Schema: public; Owner: supabase_admin
--

CREATE TRIGGER trg_check_parent_not_posting BEFORE UPDATE ON public.chart_of_accounts FOR EACH ROW EXECUTE FUNCTION public.check_parent_is_not_posting();


--
-- Name: scenario_dimension trg_scenario_dimension_set_updated_at; Type: TRIGGER; Schema: public; Owner: supabase_admin
--

CREATE TRIGGER trg_scenario_dimension_set_updated_at BEFORE UPDATE ON public.scenario_dimension FOR EACH ROW EXECUTE FUNCTION public.scenario_dimension_set_updated_at();


--
-- Name: version_dimension trg_version_dimension_set_updated_at; Type: TRIGGER; Schema: public; Owner: supabase_admin
--

CREATE TRIGGER trg_version_dimension_set_updated_at BEFORE UPDATE ON public.version_dimension FOR EACH ROW EXECUTE FUNCTION public.version_dimension_set_updated_at();


--
-- Name: dimension_hierarchy_nodes account_hierarchy_nodes_hierarchy_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: supabase_admin
--

ALTER TABLE ONLY public.dimension_hierarchy_nodes
    ADD CONSTRAINT account_hierarchy_nodes_hierarchy_id_fkey FOREIGN KEY (hierarchy_id) REFERENCES public.dimension_hierarchies(id) ON DELETE CASCADE;


--
-- Name: dimension_hierarchy_nodes account_hierarchy_nodes_parent_node_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: supabase_admin
--

ALTER TABLE ONLY public.dimension_hierarchy_nodes
    ADD CONSTRAINT account_hierarchy_nodes_parent_node_id_fkey FOREIGN KEY (parent_node_id) REFERENCES public.dimension_hierarchy_nodes(node_id) ON DELETE CASCADE;


--
-- Name: chart_of_accounts chart_of_accounts_parent_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: supabase_admin
--

ALTER TABLE ONLY public.chart_of_accounts
    ADD CONSTRAINT chart_of_accounts_parent_id_fkey FOREIGN KEY (parent_id) REFERENCES public.chart_of_accounts(id) ON DELETE SET NULL;


--
-- Name: closing_automatic_adjustment_rules closing_auto_adj_target_account_fkey; Type: FK CONSTRAINT; Schema: public; Owner: supabase_admin
--

ALTER TABLE ONLY public.closing_automatic_adjustment_rules
    ADD CONSTRAINT closing_auto_adj_target_account_fkey FOREIGN KEY (target_account_id) REFERENCES public.chart_of_accounts(id);


--
-- Name: closing_automatic_adjustment_rules closing_automatic_adjustment_rules_model_fkey; Type: FK CONSTRAINT; Schema: public; Owner: supabase_admin
--

ALTER TABLE ONLY public.closing_automatic_adjustment_rules
    ADD CONSTRAINT closing_automatic_adjustment_rules_model_fkey FOREIGN KEY (closing_model_id) REFERENCES public.closing_models(id) ON DELETE CASCADE;


--
-- Name: dim_period dim_period_parent_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: supabase_admin
--

ALTER TABLE ONLY public.dim_period
    ADD CONSTRAINT dim_period_parent_id_fkey FOREIGN KEY (parent_id) REFERENCES public.dim_period(id);


--
-- Name: dim_period dim_period_root_year_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: supabase_admin
--

ALTER TABLE ONLY public.dim_period
    ADD CONSTRAINT dim_period_root_year_id_fkey FOREIGN KEY (root_year_id) REFERENCES public.dim_period(id);


--
-- Name: fact_financial_data fact_financial_data_account_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: supabase_admin
--

ALTER TABLE ONLY public.fact_financial_data
    ADD CONSTRAINT fact_financial_data_account_id_fkey FOREIGN KEY (account_id) REFERENCES public.chart_of_accounts(id);


--
-- Name: fact_financial_data fact_financial_data_cost_center_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: supabase_admin
--

ALTER TABLE ONLY public.fact_financial_data
    ADD CONSTRAINT fact_financial_data_cost_center_id_fkey FOREIGN KEY (cost_center_id) REFERENCES public.cost_centers(id);


--
-- Name: fact_financial_data fact_financial_data_currency_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: supabase_admin
--

ALTER TABLE ONLY public.fact_financial_data
    ADD CONSTRAINT fact_financial_data_currency_id_fkey FOREIGN KEY (currency_id) REFERENCES public.currency_dimension(id);


--
-- Name: fact_financial_data fact_financial_data_division_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: supabase_admin
--

ALTER TABLE ONLY public.fact_financial_data
    ADD CONSTRAINT fact_financial_data_division_id_fkey FOREIGN KEY (division_id) REFERENCES public.divisions(id);


--
-- Name: fact_financial_data fact_financial_data_legal_entity_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: supabase_admin
--

ALTER TABLE ONLY public.fact_financial_data
    ADD CONSTRAINT fact_financial_data_legal_entity_id_fkey FOREIGN KEY (legal_entity_id) REFERENCES public.legal_entities(id);


--
-- Name: fact_financial_data fact_financial_data_period_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: supabase_admin
--

ALTER TABLE ONLY public.fact_financial_data
    ADD CONSTRAINT fact_financial_data_period_id_fkey FOREIGN KEY (period_id) REFERENCES public.dim_period(id);


--
-- Name: fact_financial_data fact_financial_data_scenario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: supabase_admin
--

ALTER TABLE ONLY public.fact_financial_data
    ADD CONSTRAINT fact_financial_data_scenario_id_fkey FOREIGN KEY (scenario_id) REFERENCES public.scenario_dimension(id);


--
-- Name: fact_financial_data fact_financial_data_version_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: supabase_admin
--

ALTER TABLE ONLY public.fact_financial_data
    ADD CONSTRAINT fact_financial_data_version_id_fkey FOREIGN KEY (version_id) REFERENCES public.version_dimension(id);


--
-- Name: SCHEMA public; Type: ACL; Schema: -; Owner: pg_database_owner
--

GRANT USAGE ON SCHEMA public TO postgres;
GRANT USAGE ON SCHEMA public TO anon;
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT USAGE ON SCHEMA public TO service_role;


--
-- Name: FUNCTION check_parent_is_not_posting(); Type: ACL; Schema: public; Owner: supabase_admin
--

GRANT ALL ON FUNCTION public.check_parent_is_not_posting() TO postgres;
GRANT ALL ON FUNCTION public.check_parent_is_not_posting() TO anon;
GRANT ALL ON FUNCTION public.check_parent_is_not_posting() TO authenticated;
GRANT ALL ON FUNCTION public.check_parent_is_not_posting() TO service_role;


--
-- Name: FUNCTION scenario_dimension_set_updated_at(); Type: ACL; Schema: public; Owner: supabase_admin
--

GRANT ALL ON FUNCTION public.scenario_dimension_set_updated_at() TO postgres;
GRANT ALL ON FUNCTION public.scenario_dimension_set_updated_at() TO anon;
GRANT ALL ON FUNCTION public.scenario_dimension_set_updated_at() TO authenticated;
GRANT ALL ON FUNCTION public.scenario_dimension_set_updated_at() TO service_role;


--
-- Name: FUNCTION trigger_set_timestamp(); Type: ACL; Schema: public; Owner: supabase_admin
--

GRANT ALL ON FUNCTION public.trigger_set_timestamp() TO postgres;
GRANT ALL ON FUNCTION public.trigger_set_timestamp() TO anon;
GRANT ALL ON FUNCTION public.trigger_set_timestamp() TO authenticated;
GRANT ALL ON FUNCTION public.trigger_set_timestamp() TO service_role;


--
-- Name: FUNCTION version_dimension_set_updated_at(); Type: ACL; Schema: public; Owner: supabase_admin
--

GRANT ALL ON FUNCTION public.version_dimension_set_updated_at() TO postgres;
GRANT ALL ON FUNCTION public.version_dimension_set_updated_at() TO anon;
GRANT ALL ON FUNCTION public.version_dimension_set_updated_at() TO authenticated;
GRANT ALL ON FUNCTION public.version_dimension_set_updated_at() TO service_role;


--
-- Name: TABLE chart_of_accounts; Type: ACL; Schema: public; Owner: supabase_admin
--

GRANT ALL ON TABLE public.chart_of_accounts TO postgres;
GRANT ALL ON TABLE public.chart_of_accounts TO anon;
GRANT ALL ON TABLE public.chart_of_accounts TO authenticated;
GRANT ALL ON TABLE public.chart_of_accounts TO service_role;


--
-- Name: TABLE closing_automatic_adjustment_rules; Type: ACL; Schema: public; Owner: supabase_admin
--

GRANT ALL ON TABLE public.closing_automatic_adjustment_rules TO postgres;
GRANT ALL ON TABLE public.closing_automatic_adjustment_rules TO anon;
GRANT ALL ON TABLE public.closing_automatic_adjustment_rules TO authenticated;
GRANT ALL ON TABLE public.closing_automatic_adjustment_rules TO service_role;


--
-- Name: TABLE closing_models; Type: ACL; Schema: public; Owner: supabase_admin
--

GRANT ALL ON TABLE public.closing_models TO postgres;
GRANT ALL ON TABLE public.closing_models TO anon;
GRANT ALL ON TABLE public.closing_models TO authenticated;
GRANT ALL ON TABLE public.closing_models TO service_role;


--
-- Name: TABLE cost_centers; Type: ACL; Schema: public; Owner: supabase_admin
--

GRANT ALL ON TABLE public.cost_centers TO postgres;
GRANT ALL ON TABLE public.cost_centers TO anon;
GRANT ALL ON TABLE public.cost_centers TO authenticated;
GRANT ALL ON TABLE public.cost_centers TO service_role;


--
-- Name: TABLE currency_dimension; Type: ACL; Schema: public; Owner: supabase_admin
--

GRANT ALL ON TABLE public.currency_dimension TO postgres;
GRANT ALL ON TABLE public.currency_dimension TO anon;
GRANT ALL ON TABLE public.currency_dimension TO authenticated;
GRANT ALL ON TABLE public.currency_dimension TO service_role;


--
-- Name: TABLE dim_period; Type: ACL; Schema: public; Owner: supabase_admin
--

GRANT ALL ON TABLE public.dim_period TO postgres;
GRANT ALL ON TABLE public.dim_period TO anon;
GRANT ALL ON TABLE public.dim_period TO authenticated;
GRANT ALL ON TABLE public.dim_period TO service_role;


--
-- Name: TABLE dimension_hierarchies; Type: ACL; Schema: public; Owner: supabase_admin
--

GRANT ALL ON TABLE public.dimension_hierarchies TO postgres;
GRANT ALL ON TABLE public.dimension_hierarchies TO anon;
GRANT ALL ON TABLE public.dimension_hierarchies TO authenticated;
GRANT ALL ON TABLE public.dimension_hierarchies TO service_role;


--
-- Name: TABLE dimension_hierarchy_nodes; Type: ACL; Schema: public; Owner: supabase_admin
--

GRANT ALL ON TABLE public.dimension_hierarchy_nodes TO postgres;
GRANT ALL ON TABLE public.dimension_hierarchy_nodes TO anon;
GRANT ALL ON TABLE public.dimension_hierarchy_nodes TO authenticated;
GRANT ALL ON TABLE public.dimension_hierarchy_nodes TO service_role;


--
-- Name: TABLE divisions; Type: ACL; Schema: public; Owner: supabase_admin
--

GRANT ALL ON TABLE public.divisions TO postgres;
GRANT ALL ON TABLE public.divisions TO anon;
GRANT ALL ON TABLE public.divisions TO authenticated;
GRANT ALL ON TABLE public.divisions TO service_role;


--
-- Name: TABLE fact_financial_data; Type: ACL; Schema: public; Owner: supabase_admin
--

GRANT ALL ON TABLE public.fact_financial_data TO postgres;
GRANT ALL ON TABLE public.fact_financial_data TO anon;
GRANT ALL ON TABLE public.fact_financial_data TO authenticated;
GRANT ALL ON TABLE public.fact_financial_data TO service_role;


--
-- Name: TABLE legal_entities; Type: ACL; Schema: public; Owner: supabase_admin
--

GRANT ALL ON TABLE public.legal_entities TO postgres;
GRANT ALL ON TABLE public.legal_entities TO anon;
GRANT ALL ON TABLE public.legal_entities TO authenticated;
GRANT ALL ON TABLE public.legal_entities TO service_role;


--
-- Name: TABLE scenario_dimension; Type: ACL; Schema: public; Owner: supabase_admin
--

GRANT ALL ON TABLE public.scenario_dimension TO postgres;
GRANT ALL ON TABLE public.scenario_dimension TO anon;
GRANT ALL ON TABLE public.scenario_dimension TO authenticated;
GRANT ALL ON TABLE public.scenario_dimension TO service_role;


--
-- Name: TABLE version_dimension; Type: ACL; Schema: public; Owner: supabase_admin
--

GRANT ALL ON TABLE public.version_dimension TO postgres;
GRANT ALL ON TABLE public.version_dimension TO anon;
GRANT ALL ON TABLE public.version_dimension TO authenticated;
GRANT ALL ON TABLE public.version_dimension TO service_role;


--
-- Name: TABLE fact_financial_data_vw; Type: ACL; Schema: public; Owner: supabase_admin
--

GRANT ALL ON TABLE public.fact_financial_data_vw TO postgres;
GRANT ALL ON TABLE public.fact_financial_data_vw TO anon;
GRANT ALL ON TABLE public.fact_financial_data_vw TO authenticated;
GRANT ALL ON TABLE public.fact_financial_data_vw TO service_role;


--
-- Name: TABLE report_rows; Type: ACL; Schema: public; Owner: supabase_admin
--

GRANT ALL ON TABLE public.report_rows TO postgres;
GRANT ALL ON TABLE public.report_rows TO anon;
GRANT ALL ON TABLE public.report_rows TO authenticated;
GRANT ALL ON TABLE public.report_rows TO service_role;


--
-- Name: TABLE vw_fact_financial_data; Type: ACL; Schema: public; Owner: supabase_admin
--

GRANT ALL ON TABLE public.vw_fact_financial_data TO postgres;
GRANT ALL ON TABLE public.vw_fact_financial_data TO anon;
GRANT ALL ON TABLE public.vw_fact_financial_data TO authenticated;
GRANT ALL ON TABLE public.vw_fact_financial_data TO service_role;


--
-- Name: TABLE vw_crosstab_prova; Type: ACL; Schema: public; Owner: supabase_admin
--

GRANT ALL ON TABLE public.vw_crosstab_prova TO postgres;
GRANT ALL ON TABLE public.vw_crosstab_prova TO anon;
GRANT ALL ON TABLE public.vw_crosstab_prova TO authenticated;
GRANT ALL ON TABLE public.vw_crosstab_prova TO service_role;


--
-- Name: TABLE vw_testo_view; Type: ACL; Schema: public; Owner: supabase_admin
--

GRANT ALL ON TABLE public.vw_testo_view TO postgres;
GRANT ALL ON TABLE public.vw_testo_view TO anon;
GRANT ALL ON TABLE public.vw_testo_view TO authenticated;
GRANT ALL ON TABLE public.vw_testo_view TO service_role;


--
-- Name: DEFAULT PRIVILEGES FOR SEQUENCES; Type: DEFAULT ACL; Schema: public; Owner: postgres
--

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON SEQUENCES TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON SEQUENCES TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON SEQUENCES TO authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON SEQUENCES TO service_role;


--
-- Name: DEFAULT PRIVILEGES FOR SEQUENCES; Type: DEFAULT ACL; Schema: public; Owner: supabase_admin
--

ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON SEQUENCES TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON SEQUENCES TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON SEQUENCES TO authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON SEQUENCES TO service_role;


--
-- Name: DEFAULT PRIVILEGES FOR FUNCTIONS; Type: DEFAULT ACL; Schema: public; Owner: postgres
--

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON FUNCTIONS TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON FUNCTIONS TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON FUNCTIONS TO authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON FUNCTIONS TO service_role;


--
-- Name: DEFAULT PRIVILEGES FOR FUNCTIONS; Type: DEFAULT ACL; Schema: public; Owner: supabase_admin
--

ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON FUNCTIONS TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON FUNCTIONS TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON FUNCTIONS TO authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON FUNCTIONS TO service_role;


--
-- Name: DEFAULT PRIVILEGES FOR TABLES; Type: DEFAULT ACL; Schema: public; Owner: postgres
--

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON TABLES TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON TABLES TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON TABLES TO authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON TABLES TO service_role;


--
-- Name: DEFAULT PRIVILEGES FOR TABLES; Type: DEFAULT ACL; Schema: public; Owner: supabase_admin
--

ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON TABLES TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON TABLES TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON TABLES TO authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON TABLES TO service_role;


--
-- PostgreSQL database dump complete
--

\unrestrict Dbt2RYFUMDoYDRRo6WrckQK106YJDfxapKCUgdTK63129p9Mo3mhyhzXBKyJgtx

