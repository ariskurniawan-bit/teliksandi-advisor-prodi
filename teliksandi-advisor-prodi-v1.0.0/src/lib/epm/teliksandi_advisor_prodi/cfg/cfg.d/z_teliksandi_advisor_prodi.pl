# ==============================================================================
# Teliksandi Advisor & Prodi (EPM: teliksandi_advisor_prodi) Configuration
# Bilingual (EN/ID) — Compatible with EPrints 3.3.x & 3.4.x — UU PDP-Compliant
# ==============================================================================

$c->{teliksandi_advisor_prodi} = {
	enabled             => 1,
	public_map_enabled  => 1,
	# nidn_all: keep "nidn" prefix for all 10-digit IDs | pddikti_auto: nidk for 88*, nup for 99*
	id_prefix_mode      => "nidn_all",
	# flexible: allow manual fallback input | strict: require picking from Master Prodi
	department_mode     => "flexible",
	ui_lang             => "auto",
	overload_ratio      => 1.5,
	max_public_advisors => 180,
	max_public_subjects => 140,
	cache_max_age       => 86400,
};

$c->{plugins}->{"Teliksandi::AdvisorProdi"}->{params}->{disable} = 0;
$c->{plugins}->{"Screen::Admin::TeliksandiAdvisorProdi"}->{params}->{disable} = 0;
$c->{plugins}->{"Screen::EPMC::TeliksandiAdvisorProdi"}->{params}->{disable} = 0;
