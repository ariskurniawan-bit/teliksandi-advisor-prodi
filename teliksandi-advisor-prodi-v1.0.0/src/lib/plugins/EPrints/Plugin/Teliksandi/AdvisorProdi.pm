package EPrints::Plugin::Teliksandi::AdvisorProdi;

use strict;
use warnings;
use utf8;
use JSON ();
use Encode ();
use POSIX qw( strftime );
use EPrints::Plugin;
our @ISA = qw( EPrints::Plugin );

sub new
{
	my( $class, %params ) = @_;
	my $self = $class->SUPER::new( %params );
	$self->{name} = "Teliksandi Advisor & Prodi Engine";
	return $self;
}

sub _repo
{
	my( $self ) = @_;
	return $self->{repository} || $self->{session};
}

sub _dbh
{
	my( $self ) = @_;
	my $repo = $self->_repo or die "No repository context\n";
	return $repo->database->{dbh};
}

sub ensure_tables
{
	my( $self ) = @_;
	my $dbh = $self->_dbh;

	$dbh->do(q{
		CREATE TABLE IF NOT EXISTS teliksandi_ap_prodi (
			id INT UNSIGNED NOT NULL AUTO_INCREMENT,
			kode_prodi VARCHAR(20) NOT NULL,
			nama_prodi VARCHAR(191) NOT NULL,
			jenjang VARCHAR(30) NOT NULL DEFAULT '',
			status_pddikti VARCHAR(40) NOT NULL DEFAULT 'Aktif',
			akreditasi VARCHAR(60) NOT NULL DEFAULT '',
			fakultas VARCHAR(120) NOT NULL DEFAULT '',
			active_flag TINYINT(1) NOT NULL DEFAULT 1,
			updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
			PRIMARY KEY (id),
			UNIQUE KEY uniq_kode_nama_jenjang (kode_prodi, nama_prodi(100), jenjang),
			KEY idx_active_kode (active_flag, kode_prodi),
			KEY idx_nama (nama_prodi(60))
		) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
	});

	$dbh->do(q{
		CREATE TABLE IF NOT EXISTS teliksandi_ap_advisors (
			id INT UNSIGNED NOT NULL AUTO_INCREMENT,
			nidn VARCHAR(20) NOT NULL DEFAULT '',
			nip VARCHAR(30) NOT NULL DEFAULT '',
			full_name VARCHAR(191) NOT NULL,
			family_name VARCHAR(120) NOT NULL,
			given_name VARCHAR(150) NOT NULL DEFAULT '',
			prodi VARCHAR(191) NOT NULL DEFAULT '',
			status VARCHAR(30) NOT NULL DEFAULT 'verified',
			note VARCHAR(255) NOT NULL DEFAULT '',
			active_flag TINYINT(1) NOT NULL DEFAULT 1,
			updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
			PRIMARY KEY (id),
			KEY idx_nidn (nidn),
			KEY idx_active_name (active_flag, full_name(80)),
			KEY idx_status (status),
			KEY idx_prodi (prodi(60))
		) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
	});

	$dbh->do(q{
		CREATE TABLE IF NOT EXISTS teliksandi_ap_settings (
			skey VARCHAR(64) NOT NULL,
			sval TEXT,
			PRIMARY KEY (skey)
		) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
	});

	return 1;
}

sub _default_settings
{
	return {
		public_map_enabled  => 1,
		id_prefix_mode      => "nidn_all",   # nidn_all | pddikti_auto
		department_mode     => "flexible",   # flexible | strict
		ui_lang             => "auto",       # auto | en | id
		overload_ratio      => 1.5,
		max_public_advisors => 180,
		max_public_subjects => 140,
		cache_max_age       => 86400,
	};
}

sub get_settings
{
	my( $self ) = @_;
	my $defs = $self->_default_settings;
	my $repo = $self->_repo;
	my $cfg = ($repo && $repo->config("teliksandi_advisor_prodi")) || {};
	my %s = ( %$defs, %$cfg );

	eval {
		$self->ensure_tables;
		my $dbh = $self->_dbh;
		my $rows = $dbh->selectall_arrayref("SELECT skey, sval FROM teliksandi_ap_settings");
		for my $r (@$rows) {
			next unless defined $r->[0] && exists $defs->{$r->[0]};
			$s{$r->[0]} = $r->[1];
		}
	};
	$s{public_map_enabled}  = $s{public_map_enabled} ? 1 : 0;
	$s{overload_ratio}      = ($s{overload_ratio} && $s{overload_ratio} > 0) ? 0 + $s{overload_ratio} : 1.5;
	$s{max_public_advisors} = int($s{max_public_advisors} || 180);
	$s{max_public_advisors} = 50  if $s{max_public_advisors} < 50;
	$s{max_public_advisors} = 400 if $s{max_public_advisors} > 400;
	$s{max_public_subjects} = int($s{max_public_subjects} || 140);
	$s{max_public_subjects} = 40  if $s{max_public_subjects} < 40;
	$s{max_public_subjects} = 300 if $s{max_public_subjects} > 300;
	return \%s;
}

sub save_settings
{
	my( $self, $in ) = @_;
	$self->ensure_tables;
	my $dbh = $self->_dbh;
	my $defs = $self->_default_settings;

	my %clean = (
		public_map_enabled  => ($in->{public_map_enabled} ? "1" : "0"),
		id_prefix_mode      => (($in->{id_prefix_mode} || "") eq "pddikti_auto" ? "pddikti_auto" : "nidn_all"),
		department_mode     => (($in->{department_mode} || "") eq "strict" ? "strict" : "flexible"),
		ui_lang             => (($in->{ui_lang} || "") =~ /^(en|id|auto)$/ ? $1 : "auto"),
		overload_ratio      => sprintf("%.2f", ($in->{overload_ratio} && $in->{overload_ratio} >= 1.0 && $in->{overload_ratio} <= 5.0) ? 0 + $in->{overload_ratio} : 1.5),
		max_public_advisors => "" . (int($in->{max_public_advisors} || 180)),
		max_public_subjects => "" . (int($in->{max_public_subjects} || 140)),
	);
	$clean{max_public_advisors} = "50"  if $clean{max_public_advisors} < 50;
	$clean{max_public_advisors} = "400" if $clean{max_public_advisors} > 400;
	$clean{max_public_subjects} = "40"  if $clean{max_public_subjects} < 40;
	$clean{max_public_subjects} = "300" if $clean{max_public_subjects} > 300;

	my $sth = $dbh->prepare("REPLACE INTO teliksandi_ap_settings (skey, sval) VALUES (?, ?)");
	for my $k (keys %clean) {
		next unless exists $defs->{$k};
		$sth->execute($k, $clean{$k});
	}
	return $self->get_settings;
}

sub format_advisor_id
{
	my( $self, $nidn, $settings ) = @_;
	$nidn //= "";
	$nidn =~ s/[^0-9]//g;
	return "" unless length($nidn) == 10;
	$settings ||= $self->get_settings;
	my $mode = $settings->{id_prefix_mode} || "nidn_all";
	if( $mode eq "pddikti_auto" ) {
		return "nidk$nidn" if $nidn =~ /^88/;
		return "nup$nidn"  if $nidn =~ /^99/;
	}
	return "nidn$nidn";
}

sub _clean_ws
{
	my( $s ) = @_;
	$s //= "";
	$s =~ s/[\r\n\t]+/ /g;
	$s =~ s/\s+/ /g;
	$s =~ s/^\s+|\s+$//g;
	return $s;
}

sub _norm_key
{
	my( $s ) = @_;
	$s = lc($s // "");
	$s =~ s/[^a-z0-9]+/ /g;
	$s =~ s/^\s+|\s+$//g;
	return $s;
}

sub _norm_ns
{
	my( $s ) = @_;
	$s = lc($s // "");
	$s =~ s/[^a-z0-9]//g;
	return $s;
}

sub _split_name
{
	my( $full ) = @_;
	$full = _clean_ws($full);
	$full =~ s/,+$//;
	$full =~ s/\.+$//;
	$full =~ s/\b([A-Za-z])\.(?=[A-Za-z]{2,})/$1. /g;
	my @toks = grep { length $_ } map { my $t = $_; $t =~ s/^,+|,+$//g; $t } split(/\s+/, $full);
	return ("", "") unless @toks;
	my %keep_up = map { $_ => 1 } qw( FX RR VM GH AT MZ MP AM SP I M H R A S W V );
	my $cap = sub {
		my $w = shift;
		return uc($w) if $w =~ /^[A-Za-z]\.$/;
		return uc($w) if $keep_up{uc($w)};
		my $lc = lc($w);
		$lc =~ s/^([a-z])/uc($1)/e;
		$lc =~ s/(-[a-z])/uc($1)/ge;
		return $lc;
	};
	if( @toks == 1 ) {
		return ( uc($toks[0]), $cap->($toks[0]) );
	}
	my $fam = uc($toks[-1]);
	$fam =~ s/\.+$//;
	my $given = join(" ", map { $cap->($_) } @toks[0 .. $#toks - 1]);
	return ($fam, $given);
}

sub _parse_csv_lines
{
	my( $text ) = @_;
	$text //= "";
	$text =~ s/^\x{FEFF}//;
	$text =~ s/\r\n/\n/g;
	$text =~ s/\r/\n/g;
	my @rows;
	my @cur;
	my $field = "";
	my $in_q = 0;
	my $len = length($text);
	for( my $i = 0; $i < $len; $i++ ) {
		my $ch = substr($text, $i, 1);
		if( $in_q ) {
			if( $ch eq '"' ) {
				if( $i + 1 < $len && substr($text, $i + 1, 1) eq '"' ) {
					$field .= '"';
					$i++;
				} else {
					$in_q = 0;
				}
			} else {
				$field .= $ch;
			}
		} else {
			if( $ch eq '"' ) {
				$in_q = 1;
			} elsif( $ch eq ',' ) {
				push @cur, $field;
				$field = "";
			} elsif( $ch eq "\n" ) {
				push @cur, $field;
				$field = "";
				push @rows, [@cur] if grep { _clean_ws($_) ne "" } @cur;
				@cur = ();
			} else {
				$field .= $ch;
			}
		}
	}
	if( length($field) || @cur ) {
		push @cur, $field;
		push @rows, [@cur] if grep { _clean_ws($_) ne "" } @cur;
	}
	return \@rows;
}

sub _csv_cell
{
	my( $v ) = @_;
	$v = "" unless defined $v;
	$v =~ s/\r?\n/ /g;
	# Protect against CSV formula injection in Excel
	$v = "'" . $v if $v =~ /^[=+\-@]/;
	if( $v =~ /[",;]/ ) {
		$v =~ s/"/""/g;
		return '"' . $v . '"';
	}
	return $v;
}

sub _strip_subject_code
{
	my( $label ) = @_;
	$label //= "";
	$label =~ s/^[A-Z0-9._-]{1,16}\s*[-:]\s+//i;
	return _clean_ws($label);
}

# ==============================================================================
# MASTER PRODI CRUD + IMPORT / EXPORT + LOOKUP
# ==============================================================================

sub list_prodi
{
	my( $self, %opts ) = @_;
	$self->ensure_tables;
	my $dbh = $self->_dbh;
	my $q = _clean_ws($opts{q} // "");
	my $only_active = $opts{active_only} ? 1 : 0;
	my @where;
	my @bind;
	if( $only_active ) {
		push @where, "active_flag = 1";
	}
	if( length $q ) {
		push @where, "(kode_prodi LIKE ? OR nama_prodi LIKE ? OR jenjang LIKE ? OR fakultas LIKE ?)";
		my $lk = "%$q%";
		push @bind, $lk, $lk, $lk, $lk;
	}
	my $sql = "SELECT id, kode_prodi, nama_prodi, jenjang, status_pddikti, akreditasi, fakultas, active_flag, updated_at FROM teliksandi_ap_prodi";
	$sql .= " WHERE " . join(" AND ", @where) if @where;
	$sql .= " ORDER BY active_flag DESC, nama_prodi ASC, jenjang ASC";
	$sql .= " LIMIT " . int($opts{limit} || 500);
	my $rows = $dbh->selectall_arrayref($sql, { Slice => {} }, @bind);
	for my $r (@$rows) {
		$r->{id} = int($r->{id});
		$r->{active_flag} = int($r->{active_flag});
		$r->{value} = "KODEPRODI" . $r->{kode_prodi} . "#" . $r->{nama_prodi};
	}
	return $rows;
}

sub lookup_prodi
{
	my( $self, $q, $limit ) = @_;
	$limit = int($limit || 150);
	$limit = 150 if $limit > 150;
	my $rows = $self->list_prodi( q => $q, active_only => 1, limit => $limit );
	my @out;
	my %seen;
	for my $r (@$rows) {
		my $val = "KODEPRODI" . $r->{kode_prodi} . "#" . $r->{nama_prodi};
		next if $seen{$val}++;
		push @out, {
			kode_prodi => $r->{kode_prodi},
			nama_prodi => $r->{nama_prodi},
			jenjang    => $r->{jenjang},
			fakultas   => $r->{fakultas},
			value      => $val,
			label      => $val . ($r->{jenjang} ? " (" . $r->{jenjang} . ")" : ""),
		};
	}
	return \@out;
}

sub save_prodi
{
	my( $self, $in ) = @_;
	$self->ensure_tables;
	my $dbh = $self->_dbh;
	my $id      = int($in->{id} || 0);
	my $kode    = _clean_ws($in->{kode_prodi} // "");
	$kode =~ s/[^0-9A-Za-z]//g;
	my $nama    = _clean_ws($in->{nama_prodi} // "");
	my $jenjang = _clean_ws($in->{jenjang} // "");
	my $status  = _clean_ws($in->{status_pddikti} // "Aktif");
	my $akred   = _clean_ws($in->{akreditasi} // "");
	my $fak     = _clean_ws($in->{fakultas} // "");
	my $active  = defined($in->{active_flag}) ? ($in->{active_flag} ? 1 : 0) : (lc($status) eq "aktif" ? 1 : 0);

	return { ok => 0, error => "kode_prodi and nama_prodi are required" } unless length($kode) && length($nama);

	if( $id > 0 ) {
		$dbh->do(
			"UPDATE teliksandi_ap_prodi SET kode_prodi=?, nama_prodi=?, jenjang=?, status_pddikti=?, akreditasi=?, fakultas=?, active_flag=? WHERE id=?",
			undef, $kode, $nama, $jenjang, $status, $akred, $fak, $active, $id
		);
		return { ok => 1, id => $id, action => "updated" };
	}

	my $sth = $dbh->prepare(q{
		INSERT INTO teliksandi_ap_prodi (kode_prodi, nama_prodi, jenjang, status_pddikti, akreditasi, fakultas, active_flag)
		VALUES (?, ?, ?, ?, ?, ?, ?)
		ON DUPLICATE KEY UPDATE
			status_pddikti = VALUES(status_pddikti),
			akreditasi     = VALUES(akreditasi),
			fakultas       = IF(VALUES(fakultas) != '', VALUES(fakultas), fakultas),
			active_flag    = VALUES(active_flag)
	});
	$sth->execute($kode, $nama, $jenjang, $status, $akred, $fak, $active);
	return { ok => 1, id => int($dbh->last_insert_id(undef, undef, "teliksandi_ap_prodi", "id") || 0), action => "saved" };
}

sub delete_prodi
{
	my( $self, $id ) = @_;
	$self->ensure_tables;
	$id = int($id || 0);
	return { ok => 0, error => "Invalid id" } unless $id > 0;
	$self->_dbh->do("DELETE FROM teliksandi_ap_prodi WHERE id=?", undef, $id);
	return { ok => 1 };
}

sub import_prodi_csv
{
	my( $self, $csv_text ) = @_;
	$self->ensure_tables;
	my $rows = _parse_csv_lines($csv_text);
	return { ok => 0, error => "Empty CSV" } unless @$rows;

	my $inserted = 0;
	my $skipped = 0;
	my $start = 0;
	# Detect header row
	my $hdr = lc(join(",", @{$rows->[0]}));
	my %col = ( kode => 0, nama => 1, status => 2, jenjang => 3, akred => 4, fak => 5 );
	if( $hdr =~ /kode/ && $hdr =~ /nama/ ) {
		$start = 1;
		for my $i (0 .. $#{$rows->[0]}) {
			my $h = lc(_clean_ws($rows->[0][$i]));
			$col{kode}    = $i if $h =~ /kode/;
			$col{nama}    = $i if $h =~ /nama/;
			$col{status}  = $i if $h =~ /status/;
			$col{jenjang} = $i if $h =~ /jenjang/;
			$col{akred}   = $i if $h =~ /akred/;
			$col{fak}     = $i if $h =~ /fakultas|faculty/;
		}
	}
	for my $idx ($start .. $#$rows) {
		my $r = $rows->[$idx];
		my $kode = _clean_ws($r->[$col{kode}] // "");
		$kode =~ s/^'//;
		$kode =~ s/\.0+$//;
		$kode =~ s/[^0-9A-Za-z]//g;
		my $nama = _clean_ws($r->[$col{nama}] // "");
		if( !length($kode) || !length($nama) ) { $skipped++; next; }
		my $status  = _clean_ws($r->[$col{status}] // "Aktif");
		my $jenjang = _clean_ws($r->[$col{jenjang}] // "");
		my $akred   = _clean_ws($r->[$col{akred}] // "");
		my $fak     = defined($col{fak}) ? _clean_ws($r->[$col{fak}] // "") : "";
		my $res = $self->save_prodi({
			kode_prodi     => $kode,
			nama_prodi     => $nama,
			jenjang        => $jenjang,
			status_pddikti => $status,
			akreditasi     => $akred,
			fakultas       => $fak,
			active_flag    => (lc($status) eq "aktif" ? 1 : 0),
		});
		if( $res->{ok} ) { $inserted++; } else { $skipped++; }
	}
	return { ok => 1, imported => $inserted, skipped => $skipped };
}

sub export_prodi_csv
{
	my( $self ) = @_;
	my $rows = $self->list_prodi( limit => 5000 );
	my $out = "kode_prodi,nama_prodi,jenjang,status_pddikti,akreditasi,fakultas,active_flag,rama_value\n";
	for my $r (@$rows) {
		$out .= join(",", map { _csv_cell($_) } (
			$r->{kode_prodi}, $r->{nama_prodi}, $r->{jenjang},
			$r->{status_pddikti}, $r->{akreditasi}, $r->{fakultas},
			$r->{active_flag}, $r->{value}
		)) . "\n";
	}
	return $out;
}

# ==============================================================================
# MASTER ADVISORS CRUD + IMPORT / EXPORT + LOOKUP
# ==============================================================================

sub list_advisors
{
	my( $self, %opts ) = @_;
	$self->ensure_tables;
	my $dbh = $self->_dbh;
	my $q = _clean_ws($opts{q} // "");
	my $status = _clean_ws($opts{status} // "");
	my $only_active = $opts{active_only} ? 1 : 0;
	my $limit = int($opts{limit} || 200);
	$limit = 5000 if $limit > 5000;
	my $offset = int($opts{offset} || 0);
	$offset = 0 if $offset < 0;

	my @where;
	my @bind;
	push @where, "active_flag = 1" if $only_active;
	if( $status && $status ne "all" ) {
		push @where, "status = ?";
		push @bind, $status;
	}
	if( length $q ) {
		my $lk = "%$q%";
		my $q_dig = $q;
		$q_dig =~ s/^(nidn|nidk|nup)//i;
		$q_dig =~ s/\s+//g;
		push @where, "(full_name LIKE ? OR family_name LIKE ? OR given_name LIKE ? OR nidn LIKE ? OR prodi LIKE ?)";
		push @bind, $lk, $lk, $lk, "%$q_dig%", $lk;
	}
	my $wsql = @where ? (" WHERE " . join(" AND ", @where)) : "";
	my ($total) = $dbh->selectrow_array("SELECT COUNT(*) FROM teliksandi_ap_advisors$wsql", undef, @bind);
	my $rows = $dbh->selectall_arrayref(
		"SELECT id, nidn, nip, full_name, family_name, given_name, prodi, status, note, active_flag, updated_at FROM teliksandi_ap_advisors$wsql ORDER BY active_flag DESC, full_name ASC LIMIT $limit OFFSET $offset",
		{ Slice => {} }, @bind
	);
	my $settings = $self->get_settings;
	for my $r (@$rows) {
		$r->{id} = int($r->{id});
		$r->{active_flag} = int($r->{active_flag});
		$r->{formatted_id} = $self->format_advisor_id($r->{nidn}, $settings);
	}
	return wantarray ? ($rows, int($total || 0)) : $rows;
}

sub lookup_advisors
{
	my( $self, $q, $limit ) = @_;
	$q = _clean_ws($q // "");
	return [] if length($q) < 2;
	$limit = int($limit || 15);
	$limit = 15 if $limit > 15;
	my $settings = $self->get_settings;
	my $rows = $self->list_advisors( q => $q, active_only => 1, limit => $limit );
	my @out;
	for my $r (@$rows) {
		# Never return NIP or gender in form autocomplete!
		push @out, {
			full_name    => $r->{full_name},
			family_name  => $r->{family_name},
			given_name   => $r->{given_name},
			formatted_id => $self->format_advisor_id($r->{nidn}, $settings),
			prodi        => $r->{prodi},
			status       => $r->{status},
		};
	}
	return \@out;
}

sub save_advisor
{
	my( $self, $in ) = @_;
	$self->ensure_tables;
	my $dbh = $self->_dbh;
	my $id    = int($in->{id} || 0);
	my $nidn  = _clean_ws($in->{nidn} // "");
	$nidn =~ s/^'//;
	$nidn =~ s/^(nidn|nidk|nup)//i;
	$nidn =~ s/\s+//g;
	my $nip   = _clean_ws($in->{nip} // "");
	$nip =~ s/^'//;
	$nip =~ s/\s+//g;
	my $full  = _clean_ws($in->{full_name} // "");
	my $fam   = _clean_ws($in->{family_name} // "");
	my $given = _clean_ws($in->{given_name} // "");
	if( !length($full) && (length($fam) || length($given)) ) {
		$full = _clean_ws("$given $fam");
	}
	if( !length($fam) && length($full) ) {
		($fam, $given) = _split_name($full);
	}
	my $prodi  = _clean_ws($in->{prodi} // "");
	my $note   = _clean_ws($in->{note} // "");
	my $status = _clean_ws($in->{status} // "");
	if( !$status ) {
		$status = (length($nidn) == 10 && $nidn =~ /^\d{10}$/) ? "verified" : "no_nidn";
	}
	my $active = defined($in->{active_flag}) ? ($in->{active_flag} ? 1 : 0) : ($status eq "conflict" ? 0 : 1);

	return { ok => 0, error => "full_name / family_name is required" } unless length($full) && length($fam);

	# Conflict check against other active records with same 10-digit NIDN
	if( length($nidn) == 10 && $status eq "verified" && $active ) {
		my $dup = $dbh->selectrow_arrayref(
			"SELECT id, full_name FROM teliksandi_ap_advisors WHERE nidn=? AND id != ? AND active_flag=1 AND status='verified' LIMIT 1",
			undef, $nidn, $id
		);
		if( $dup ) {
			return {
				ok    => 0,
				error => "NIDN $nidn is already assigned to " . $dup->[1] . " (id=" . $dup->[0] . "). Mark as conflict or verify first.",
			};
		}
	}

	if( $id > 0 ) {
		$dbh->do(
			"UPDATE teliksandi_ap_advisors SET nidn=?, nip=?, full_name=?, family_name=?, given_name=?, prodi=?, status=?, note=?, active_flag=? WHERE id=?",
			undef, $nidn, $nip, $full, $fam, $given, $prodi, $status, $note, $active, $id
		);
		return { ok => 1, id => $id, action => "updated" };
	}

	$dbh->do(
		"INSERT INTO teliksandi_ap_advisors (nidn, nip, full_name, family_name, given_name, prodi, status, note, active_flag) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
		undef, $nidn, $nip, $full, $fam, $given, $prodi, $status, $note, $active
	);
	return { ok => 1, id => int($dbh->last_insert_id(undef, undef, "teliksandi_ap_advisors", "id") || 0), action => "created" };
}

sub delete_advisor
{
	my( $self, $id ) = @_;
	$self->ensure_tables;
	$id = int($id || 0);
	return { ok => 0, error => "Invalid id" } unless $id > 0;
	$self->_dbh->do("DELETE FROM teliksandi_ap_advisors WHERE id=?", undef, $id);
	return { ok => 1 };
}

sub import_advisors_csv
{
	my( $self, $csv_text ) = @_;
	$self->ensure_tables;
	my $rows = _parse_csv_lines($csv_text);
	return { ok => 0, error => "Empty CSV" } unless @$rows;

	my $dbh = $self->_dbh;
	my $imported = 0;
	my $updated = 0;
	my $conflicts = 0;
	my $skipped = 0;
	my $start = 0;
	my %col = ( nidn => 0, name => 1, family => -1, given => -1, nip => -1, prodi => 2 );
	my $hdr = lc(join(",", @{$rows->[0]}));
	if( $hdr =~ /nidn|nama|name|family/ ) {
		$start = 1;
		%col = ( nidn => -1, name => -1, family => -1, given => -1, nip => -1, prodi => -1 );
		for my $i (0 .. $#{$rows->[0]}) {
			my $h = lc(_clean_ws($rows->[0][$i]));
			$col{nidn}   = $i if $col{nidn} < 0 && $h =~ /nidn|nidk|nup/;
			$col{family} = $i if $col{family} < 0 && $h =~ /family|belakang|last/;
			$col{given}  = $i if $col{given} < 0 && $h =~ /given|depan|first/;
			$col{name}   = $i if $col{name} < 0 && $h =~ /nama|full.?name|^name$/;
			$col{nip}    = $i if $col{nip} < 0 && $h =~ /\bnip\b/;
			$col{prodi}  = $i if $col{prodi} < 0 && $h =~ /prodi|program|dept|department/;
		}
	}

	for my $idx ($start .. $#$rows) {
		my $r = $rows->[$idx];
		my $nidn = $col{nidn} >= 0 ? _clean_ws($r->[$col{nidn}] // "") : "";
		$nidn =~ s/^'//; $nidn =~ s/^(nidn|nidk|nup)//i; $nidn =~ s/\.0+$//; $nidn =~ s/\s+//g;
		$nidn = "" unless $nidn =~ /^\d{10}$/;

		my $nip = $col{nip} >= 0 ? _clean_ws($r->[$col{nip}] // "") : "";
		$nip =~ s/^'//; $nip =~ s/\.0+$//; $nip =~ s/\s+//g;

		my $fam   = $col{family} >= 0 ? _clean_ws($r->[$col{family}] // "") : "";
		my $given = $col{given}  >= 0 ? _clean_ws($r->[$col{given}]  // "") : "";
		my $name  = $col{name}   >= 0 ? _clean_ws($r->[$col{name}]   // "") : "";
		$name =~ s/,+$//;
		if( !length($name) && (length($fam) || length($given)) ) {
			$name = _clean_ws("$given $fam");
		}
		if( !length($name) || lc($name) =~ /update data|url sumber|nama dosen/ ) {
			$skipped++;
			next;
		}
		if( !length($fam) ) {
			($fam, $given) = _split_name($name);
		}
		my $prodi = $col{prodi} >= 0 ? _clean_ws($r->[$col{prodi}] // "") : "";

		if( length($nidn) == 10 ) {
			my $existing = $dbh->selectrow_arrayref(
				"SELECT id, full_name FROM teliksandi_ap_advisors WHERE nidn=? LIMIT 1",
				undef, $nidn
			);
			if( $existing ) {
				if( _norm_ns($existing->[1]) eq _norm_ns($name) ) {
					$dbh->do(
						"UPDATE teliksandi_ap_advisors SET prodi=IF(? != '', ?, prodi), nip=IF(? != '', ?, nip) WHERE id=?",
						undef, $prodi, $prodi, $nip, $nip, $existing->[0]
					);
					$updated++;
				} else {
					$dbh->do(
						"INSERT INTO teliksandi_ap_advisors (nidn, nip, full_name, family_name, given_name, prodi, status, note, active_flag) VALUES (?, ?, ?, ?, ?, ?, 'conflict', ?, 0)",
						undef, $nidn, $nip, $name, $fam, $given, $prodi, "CSV collision with " . $existing->[1]
					);
					$conflicts++;
				}
				next;
			}
		}

		my $st = length($nidn) == 10 ? "verified" : "no_nidn";
		$dbh->do(
			"INSERT INTO teliksandi_ap_advisors (nidn, nip, full_name, family_name, given_name, prodi, status, note, active_flag) VALUES (?, ?, ?, ?, ?, ?, ?, '', 1)",
			undef, $nidn, $nip, $name, $fam, $given, $prodi, $st
		);
		$imported++;
	}
	return { ok => 1, imported => $imported, updated => $updated, conflicts => $conflicts, skipped => $skipped };
}

sub export_advisors_csv
{
	my( $self ) = @_;
	my ($rows) = $self->list_advisors( limit => 5000 );
	my $out = "nidn,family_name,given_name,full_name,prodi,status,active_flag,note\n";
	for my $r (@$rows) {
		$out .= join(",", map { _csv_cell($_) } (
			$r->{nidn}, $r->{family_name}, $r->{given_name},
			$r->{full_name}, $r->{prodi}, $r->{status},
			$r->{active_flag}, $r->{note}
		)) . "\n";
	}
	return $out;
}

# ==============================================================================
# SHARED ADVISOR IDENTITY & ARCHIVE SCANNER (UU PDP-SAFE PUBLIC vs FULL ADMIN)
# ==============================================================================

sub _load_master_maps
{
	my( $self ) = @_;
	$self->ensure_tables;
	my $dbh = $self->_dbh;
	my $adv_rows = $dbh->selectall_arrayref(
		"SELECT id, nidn, full_name, family_name, given_name, prodi, status, active_flag FROM teliksandi_ap_advisors",
		{ Slice => {} }
	);
	my %by_nidn;
	my %conflict_nidns;
	for my $a (@$adv_rows) {
		my $nidn = $a->{nidn} // "";
		next unless $nidn =~ /^\d{10}$/;
		if( $a->{status} eq "conflict" ) {
			$conflict_nidns{$nidn} = 1;
		} elsif( $a->{active_flag} && $a->{status} eq "verified" ) {
			$by_nidn{$nidn} = $a;
		}
	}

	my $prodi_rows = $dbh->selectall_arrayref(
		"SELECT kode_prodi, nama_prodi, jenjang, active_flag FROM teliksandi_ap_prodi",
		{ Slice => {} }
	);
	my %kode_to_canonical;
	for my $p (@$prodi_rows) {
		my $k = $p->{kode_prodi};
		if( $p->{active_flag} || !exists $kode_to_canonical{$k} ) {
			$kode_to_canonical{$k} = "KODEPRODI" . $k . "#" . $p->{nama_prodi};
		}
	}
	return (\%by_nidn, \%conflict_nidns, \%kode_to_canonical);
}

sub _canonical_dept
{
	my( $dept, $kode_map ) = @_;
	$dept = _clean_ws($dept // "");
	return "Unspecified" unless length $dept;
	if( $dept =~ /^[^A-Za-z0-9]*(?:K+|C)?(?:KODE|CODE)\s*PROD[I1]\s*(\d+)#(.+)$/i ) {
		my( $k, $nm ) = ( $1, _clean_ws($2) );
		return $kode_map->{$k} if exists $kode_map->{$k};
		return "Unspecified" if length($k) >= 7;
		return "KODEPRODI$k#$nm";
	}
	if( $dept =~ /^(\d{4,6})(?:\s*#.*)?$/ ) {
		my $k = $1;
		return $kode_map->{$k} if exists $kode_map->{$k};
	}
	return $dept;
}

sub _is_pii_like_dept
{
	my( $val ) = @_;
	return 0 unless defined $val && length $val;
	return ($val =~ /(?:nidn|nidk|\bnup\b|\d{7,})/i) ? 1 : 0;
}

sub _resolve_advisor_key
{
	my( $raw_id, $fam, $given, $by_nidn, $conflict_nidns ) = @_;
	$fam = _clean_ws($fam // "");
	$given = _clean_ws($given // "");
	my $full_disp = length($given) ? "$fam, $given" : $fam;
	$full_disp = _clean_ws($full_disp);
	return undef unless length $full_disp;

	my $id_clean = _clean_ws($raw_id // "");
	$id_clean =~ s/^(nidn|nidk|nup)\s*//i;
	if( $id_clean =~ /^(\d{10})$/ ) {
		my $nidn = $1;
		if( exists $by_nidn->{$nidn} ) {
			my $m = $by_nidn->{$nidn};
			my $disp = $m->{family_name} . (length($m->{given_name}) ? ", " . $m->{given_name} : "");
			return {
				key    => "nidn:$nidn",
				nidn   => $nidn,
				name   => $disp,
				prodi  => $m->{prodi} || "",
				status => "verified",
			};
		}
		if( exists $conflict_nidns->{$nidn} ) {
			return {
				key    => "conf:$nidn:" . _norm_ns("$given$fam"),
				nidn   => $nidn,
				name   => $full_disp,
				prodi  => "",
				status => "conflict",
			};
		}
		return {
			key    => "unreg:$nidn",
			nidn   => $nidn,
			name   => $full_disp,
			prodi  => "",
			status => "unregistered",
		};
	}

	# Fallback for advisors without valid NIDN: normalize name so they don't collapse into "nidnblm ada"!
	my $nk = _norm_key("$given $fam");
	$nk =~ s/\b(prof|dr|drs|dra|ir|s\.?t|s\.?e|s\.?h|s\.?p|s\.?si|s\.?sos|s\.?ked|s\.?km|s\.?pd|s\.?pt|s\.?pi|m\.?si|m\.?t|m\.?m|m\.?h|m\.?p|m\.?sc|m\.?hum|m\.?kes|m\.?pd|ph\.?d|apt|drg|ners)\b//gi;
	$nk = _norm_ns($nk) || _norm_ns("$fam$given");
	return undef unless length $nk;
	return {
		key    => "nonidn:$nk",
		nidn   => "",
		name   => $full_disp,
		prodi  => "",
		status => "no_nidn",
	};
}

sub cache_file
{
	my( $self ) = @_;
	my $repo = $self->_repo;
	my $var = $repo->config("variables_path") || ($repo->config("archiveroot") . "/var");
	return "$var/teliksandi_advisor_map_cache.json";
}

sub build_public_map_cache
{
	my( $self ) = @_;
	my $dbh = $self->_dbh;
	my $settings = $self->get_settings;
	my ($by_nidn, $conflict_nidns, $kode_map) = $self->_load_master_maps;

	# Load subject labels (English/default)
	my %subj_label;
	my $srows = $dbh->selectall_arrayref("SELECT subjectid, name_name FROM subject_name_name WHERE name_name IS NOT NULL AND name_name != ''");
	for my $r (@$srows) {
		next if exists $subj_label{$r->[0]};
		$subj_label{$r->[0]} = _strip_subject_code($r->[1]);
	}

	# Load archive eprint metadata (public live archive only!)
	my $eprows = $dbh->selectall_arrayref(q{
		SELECT eprintid, COALESCE(title, ''), COALESCE(date_year, 0), COALESCE(thesis_type, ''), COALESCE(department, ''), COALESCE(type, '')
		FROM eprint
		WHERE eprint_status = 'archive'
	});
	my %ep;
	my ($ymin, $ymax) = (9999, 0);
	for my $r (@$eprows) {
		my $eid = int($r->[0]);
		my $yr  = int($r->[2] || 0);
		$yr = 0 if $yr < 1950 || $yr > 2100;
		$ymin = $yr if $yr && $yr < $ymin;
		$ymax = $yr if $yr && $yr > $ymax;
		$ep{$eid} = {
			title => _clean_ws($r->[1]),
			year  => $yr,
			ttype => ($r->[3] || $r->[5] || "other"),
			dept  => _canonical_dept($r->[4], $kode_map),
			subjs => [],
		};
	}
	$ymin = 2000 if $ymin == 9999;
	$ymax = (strftime("%Y", gmtime) + 0) if $ymax == 0;

	# Load eprint subjects
	my $esrows = $dbh->selectall_arrayref("SELECT eprintid, subjects FROM eprint_subjects WHERE subjects IS NOT NULL AND subjects != ''");
	for my $r (@$esrows) {
		my $eid = int($r->[0]);
		next unless exists $ep{$eid};
		push @{$ep{$eid}->{subjs}}, $r->[1];
	}

	# Load contributors and group advisors (NO PII exposed in output!)
	my $crows = $dbh->selectall_arrayref(q{
		SELECT n.eprintid, n.pos, COALESCE(n.contributors_name_family, ''), COALESCE(n.contributors_name_given, ''), COALESCE(i.contributors_id, '')
		FROM eprint_contributors_name n
		LEFT JOIN eprint_contributors_id i ON n.eprintid = i.eprintid AND n.pos = i.pos
		ORDER BY n.eprintid, n.pos
	});

	my %valid_prodi = map { $_ => 1 } values %$kode_map;
	my $has_master_prodi = scalar(keys %valid_prodi) ? 1 : 0;

	my %adv;
	my %subj_cnt;
	my %subj_yr;
	my %as_edge;      # "advKey\tsubjId" -> { w, yrs }
	my %co_edge;      # "advKey1\tadvKey2" -> { w, yrs, subjs }
	my %ep_advisors;  # eid -> [advKey, ...]
	my %prodi_set;

	for my $r (@$crows) {
		my ($eid, $pos, $fam, $given, $cid) = (int($r->[0]), int($r->[1]), $r->[2], $r->[3], $r->[4]);
		next unless exists $ep{$eid};
		my $res = _resolve_advisor_key($cid, $fam, $given, $by_nidn, $conflict_nidns);
		next unless $res;
		my $k = $res->{key};
		my $e = $ep{$eid};
		my $yr = $e->{year};
		my $dept = $e->{dept};
		my $safe_dept = ($dept && $dept ne "Unspecified" && !_is_pii_like_dept($dept) && (!$has_master_prodi || $valid_prodi{$dept})) ? $dept : "";
		my $safe_master_prodi = ($res->{prodi} && !_is_pii_like_dept($res->{prodi})) ? $res->{prodi} : "";

		my $arec = ($adv{$k} ||= {
			name        => $res->{name},
			prodi       => $safe_master_prodi,
			dept_counts => {},
			total       => 0,
			p1          => 0,
			p2          => 0,
			years       => {},
			ttypes      => {},
			subjs       => {},
			works       => [],
		});
		$arec->{total}++;
		$arec->{p1}++ if $pos == 0;
		$arec->{p2}++ if $pos > 0;
		$arec->{years}{$yr}++ if $yr;
		$arec->{ttypes}{$e->{ttype}}++;
		$arec->{dept_counts}{$safe_dept}++ if $safe_dept;
		push @{$arec->{works}}, [$eid, $yr, $e->{title}, $e->{ttype}] if @{$arec->{works}} < 25 || $yr >= $ymax - 3;

		for my $sid (@{$e->{subjs}}) {
			next unless exists $subj_label{$sid};
			$arec->{subjs}{$sid}++;
			$subj_cnt{$sid}++;
			$subj_yr{$sid}{$yr}++ if $yr;
			my $ek = "$k\t$sid";
			my $ed = ($as_edge{$ek} ||= { w => 0, yrs => {} });
			$ed->{w}++;
			$ed->{yrs}{$yr}++ if $yr;
		}

		push @{$ep_advisors{$eid}}, $k;
	}

	# Build co-supervision edges (advisor <-> advisor)
	for my $eid (keys %ep_advisors) {
		my @ks = do { my %u; grep { !$u{$_}++ } @{$ep_advisors{$eid}} };
		next unless @ks >= 2;
		@ks = sort @ks;
		my $e = $ep{$eid};
		my $yr = $e->{year};
		for( my $i = 0; $i < $#ks; $i++ ) {
			for( my $j = $i + 1; $j < @ks; $j++ ) {
				my $ck = $ks[$i] . "\t" . $ks[$j];
				my $ce = ($co_edge{$ck} ||= { w => 0, yrs => {}, subjs => {} });
				$ce->{w}++;
				$ce->{yrs}{$yr}++ if $yr;
				for my $sid (@{$e->{subjs}}) {
					$ce->{subjs}{$sid}++ if exists $subj_label{$sid};
				}
			}
		}
	}

	# Select top advisors & subjects for smooth interactive canvas rendering
	my $max_adv  = $settings->{max_public_advisors};
	my $max_subj = $settings->{max_public_subjects};
	my @top_adv_keys = sort { $adv{$b}{total} <=> $adv{$a}{total} } keys %adv;
	splice(@top_adv_keys, $max_adv) if @top_adv_keys > $max_adv;
	my %keep_adv;
	my %adv_opaque;
	my $seq = 1;
	for my $k (@top_adv_keys) {
		$keep_adv{$k} = 1;
		$adv_opaque{$k} = "adv_" . ($seq++);
	}

	my @top_subj_ids = sort { $subj_cnt{$b} <=> $subj_cnt{$a} } keys %subj_cnt;
	splice(@top_subj_ids, $max_subj) if @top_subj_ids > $max_subj;
	my %keep_subj = map { $_ => 1 } @top_subj_ids;

	my @advisors_out;
	for my $k (@top_adv_keys) {
		my $arec = $adv{$k};
		my $best_prodi = $arec->{prodi};
		if( !$best_prodi || $best_prodi eq "Unspecified" ) {
			my $dc = $arec->{dept_counts};
			my ($top_d) = sort { $dc->{$b} <=> $dc->{$a} } keys %$dc;
			$best_prodi = $top_d || "Unspecified";
		}
		$best_prodi = "Unspecified" if _is_pii_like_dept($best_prodi);
		$prodi_set{$best_prodi} = 1 if $best_prodi && $best_prodi ne "Unspecified";
		my $sj = $arec->{subjs};
		my @tsubj = sort { $sj->{$b} <=> $sj->{$a} } keys %$sj;
		splice(@tsubj, 8) if @tsubj > 8;
		my @works = sort { $b->[1] <=> $a->[1] || $b->[0] <=> $a->[0] } @{$arec->{works}};
		my %seen_w;
		my @recent;
		for my $w (@works) {
			next if $seen_w{$w->[0]}++;
			push @recent, { eprintid => $w->[0], year => $w->[1], title => $w->[2], thesis_type => $w->[3] };
			last if @recent >= 8;
		}
		# STRICT UU PDP COMPLIANCE: zero nidn, zero nidk, zero nup, zero nip, zero email!
		push @advisors_out, {
			id            => $adv_opaque{$k},
			name          => $arec->{name},
			prodi         => $best_prodi,
			total         => $arec->{total},
			p1            => $arec->{p1},
			p2            => $arec->{p2},
			years         => $arec->{years},
			thesis_counts => $arec->{ttypes},
			top_subjects  => [ map { { id => $_, label => $subj_label{$_}, count => $sj->{$_} } } @tsubj ],
			recent_works  => \@recent,
		};
	}

	my @subjects_out;
	for my $sid (@top_subj_ids) {
		push @subjects_out, {
			id    => $sid,
			label => $subj_label{$sid},
			count => $subj_cnt{$sid},
			years => $subj_yr{$sid} || {},
		};
	}

	my @as_out;
	for my $ek (keys %as_edge) {
		my ($k, $sid) = split(/\t/, $ek, 2);
		next unless $keep_adv{$k} && $keep_subj{$sid};
		push @as_out, {
			advisor => $adv_opaque{$k},
			subject => $sid,
			weight  => $as_edge{$ek}{w},
			years   => $as_edge{$ek}{yrs},
		};
	}
	@as_out = sort { $b->{weight} <=> $a->{weight} } @as_out;
	splice(@as_out, 2500) if @as_out > 2500;

	my @co_out;
	for my $ck (keys %co_edge) {
		my ($k1, $k2) = split(/\t/, $ck, 2);
		next unless $keep_adv{$k1} && $keep_adv{$k2};
		my $ce = $co_edge{$ck};
		my $p1 = (grep { $_->{id} eq $adv_opaque{$k1} } @advisors_out)[0]{prodi} || "";
		my $p2 = (grep { $_->{id} eq $adv_opaque{$k2} } @advisors_out)[0]{prodi} || "";
		my @sh = sort { $ce->{subjs}{$b} <=> $ce->{subjs}{$a} } keys %{$ce->{subjs}};
		splice(@sh, 3) if @sh > 3;
		push @co_out, {
			source          => $adv_opaque{$k1},
			target          => $adv_opaque{$k2},
			weight          => $ce->{w},
			years           => $ce->{yrs},
			cross_prodi     => ($p1 ne "" && $p2 ne "" && $p1 ne $p2) ? 1 : 0,
			shared_subjects => [ map { $subj_label{$_} } @sh ],
		};
	}
	@co_out = sort { $b->{weight} <=> $a->{weight} } @co_out;
	splice(@co_out, 2000) if @co_out > 2000;

	my %payload = (
		meta => {
			generated_at   => strftime("%Y-%m-%d %H:%M:%S UTC", gmtime),
			total_works    => scalar(keys %ep_advisors),
			total_advisors => scalar(@advisors_out),
			total_subjects => scalar(@subjects_out),
			all_advisors   => scalar(keys %adv),
			year_min       => $ymin,
			year_max       => $ymax,
			prodi_list     => [ sort keys %prodi_set ],
			privacy_mode   => "UU_PDP_PUBLIC_NO_PII",
		},
		advisors              => \@advisors_out,
		subjects              => \@subjects_out,
		advisor_subject_edges => \@as_out,
		co_supervision_edges  => \@co_out,
	);

	my $json = JSON->new->utf8->canonical->encode(\%payload);
	my $file = $self->cache_file;
	my $tmp  = "$file.tmp.$$";
	open(my $fh, ">:raw", $tmp) or die "Cannot write $tmp: $!\n";
	print $fh $json;
	close $fh;
	chmod 0644, $tmp;
	rename($tmp, $file) or die "Cannot rename $tmp -> $file: $!\n";
	return $json;
}

sub read_or_build_public_cache
{
	my( $self, %opts ) = @_;
	my $file = $self->cache_file;
	my $max_age = $self->get_settings->{cache_max_age} || 86400;
	if( !$opts{force} && -s $file ) {
		my $age = time() - (stat($file))[9];
		if( $age < $max_age ) {
			open(my $fh, "<:raw", $file) or return $self->build_public_map_cache;
			local $/;
			my $data = <$fh>;
			close $fh;
			return $data if defined $data && length $data > 10;
		}
	}
	return $self->build_public_map_cache;
}

# ==============================================================================
# INTERNAL ANALYTICS (ADMIN + EDITOR — INCLUDES NIDN, RATIO, LKPS, SUBJECTS)
# ==============================================================================

sub query_internal_analytics
{
	my( $self, %params ) = @_;
	my $dbh = $self->_dbh;
	my $settings = $self->get_settings;
	my ($by_nidn, $conflict_nidns, $kode_map) = $self->_load_master_maps;

	my $yfrom = int($params{year_from} || 0);
	my $yto   = int($params{year_to}   || 0);
	my $prodi_f = _clean_ws($params{prodi} // "");
	my $ttype_f = _clean_ws($params{thesis_type} // "all");
	my $status_f = _clean_ws($params{status} // "all");
	my $q = lc(_clean_ws($params{q} // ""));
	my $limit = int($params{limit} || 200);
	$limit = 5000 if $limit > 5000;

	my %subj_label;
	my $srows = $dbh->selectall_arrayref("SELECT subjectid, name_name FROM subject_name_name WHERE name_name IS NOT NULL AND name_name != ''");
	for my $r (@$srows) {
		$subj_label{$r->[0]} = _strip_subject_code($r->[1]) unless exists $subj_label{$r->[0]};
	}

	my @ep_where = ("e.eprint_status = 'archive'");
	my @ep_bind;
	if( $yfrom > 0 ) { push @ep_where, "e.date_year >= ?"; push @ep_bind, $yfrom; }
	if( $yto > 0 )   { push @ep_where, "e.date_year <= ?"; push @ep_bind, $yto; }

	my $eprows = $dbh->selectall_arrayref(
		"SELECT e.eprintid, COALESCE(e.date_year, 0), COALESCE(e.thesis_type, ''), COALESCE(e.department, ''), COALESCE(e.type, '') FROM eprint e WHERE " . join(" AND ", @ep_where),
		undef, @ep_bind
	);

	my %ep;
	my %all_prodi;
	for my $r (@$eprows) {
		my $dept = _canonical_dept($r->[3], $kode_map);
		$all_prodi{$dept} = 1 if $dept && $dept ne "Unspecified";
		my $tt = $r->[2] || $r->[4] || "other";
		next if $prodi_f && $prodi_f ne "all" && $dept ne $prodi_f;
		next if $ttype_f && $ttype_f ne "all" && $tt ne $ttype_f;
		$ep{int($r->[0])} = { yr => int($r->[1]), tt => $tt, dept => $dept, subjs => [] };
	}

	my $esrows = $dbh->selectall_arrayref("SELECT eprintid, subjects FROM eprint_subjects WHERE subjects IS NOT NULL AND subjects != ''");
	for my $r (@$esrows) {
		my $eid = int($r->[0]);
		push @{$ep{$eid}->{subjs}}, $r->[1] if exists $ep{$eid};
	}

	my $crows = $dbh->selectall_arrayref(q{
		SELECT n.eprintid, n.pos, COALESCE(n.contributors_name_family, ''), COALESCE(n.contributors_name_given, ''), COALESCE(i.contributors_id, '')
		FROM eprint_contributors_name n
		LEFT JOIN eprint_contributors_id i ON n.eprintid = i.eprintid AND n.pos = i.pos
		ORDER BY n.eprintid, n.pos
	});

	my %adv;
	my %prodi_totals;
	my %prodi_advs;
	my $total_links = 0;

	for my $r (@$crows) {
		my ($eid, $pos, $fam, $given, $cid) = (int($r->[0]), int($r->[1]), $r->[2], $r->[3], $r->[4]);
		next unless exists $ep{$eid};
		my $res = _resolve_advisor_key($cid, $fam, $given, $by_nidn, $conflict_nidns);
		next unless $res;
		next if $status_f && $status_f ne "all" && $res->{status} ne $status_f;

		my $k = $res->{key};
		my $e = $ep{$eid};
		my $dept = $e->{dept};
		my $a = ($adv{$k} ||= {
			name        => $res->{name},
			nidn        => $res->{nidn},
			nidn_disp   => $self->format_advisor_id($res->{nidn}, $settings),
			prodi       => $res->{prodi} || $dept,
			dept_counts => {},
			status      => $res->{status},
			total       => 0,
			p1          => 0,
			p2          => 0,
			s1          => 0,
			s2          => 0,
			s3          => 0,
			d3          => 0,
			other       => 0,
			subjs       => {},
		});
		$a->{total}++;
		$a->{p1}++ if $pos == 0;
		$a->{p2}++ if $pos > 0;
		my $tt = $e->{tt};
		if( $tt eq "skripsi" )     { $a->{s1}++; }
		elsif( $tt eq "masters" )  { $a->{s2}++; }
		elsif( $tt eq "doctoral" ) { $a->{s3}++; }
		elsif( $tt eq "diploma" )  { $a->{d3}++; }
		else                       { $a->{other}++; }
		$a->{dept_counts}{$dept}++ if $dept ne "Unspecified";
		for my $sid (@{$e->{subjs}}) {
			$a->{subjs}{$sid}++ if exists $subj_label{$sid};
		}
		$prodi_totals{$dept}++;
		$prodi_advs{$dept}{$k} = 1;
		$total_links++;
	}

	my $overload = $settings->{overload_ratio} || 1.5;
	my @items;
	my ($cnt_verified, $cnt_nonidn, $cnt_conflict, $cnt_high) = (0, 0, 0, 0);

	for my $k (keys %adv) {
		my $arec = $adv{$k};
		my $top_dept = $arec->{prodi};
		if( !$top_dept || $top_dept eq "Unspecified" ) {
			my $dc = $arec->{dept_counts};
			($top_dept) = sort { $dc->{$b} <=> $dc->{$a} } keys %$dc;
			$top_dept ||= "Unspecified";
		}
		my $sj = $arec->{subjs};
		my @ts = sort { $sj->{$b} <=> $sj->{$a} } keys %$sj;
		my @top_subj = map { { id => $_, label => $subj_label{$_}, count => $sj->{$_} } } (@ts > 6 ? @ts[0..5] : @ts);

		if( length $q ) {
			my $hay = lc(join(" ", $arec->{name}, $arec->{nidn}, $arec->{nidn_disp}, $top_dept, map { $_->{label} } @top_subj));
			next unless index($hay, $q) >= 0;
		}

		my $pd_adv_cnt = scalar(keys %{$prodi_advs{$top_dept} || {}}) || 1;
		my $pd_avg = ($prodi_totals{$top_dept} || $arec->{total}) / $pd_adv_cnt;
		$pd_avg = 1 if $pd_avg < 1;
		my $ratio = $arec->{total} / $pd_avg;
		my $level = ($ratio >= $overload) ? "high" : (($ratio <= 0.5) ? "low" : "normal");

		$cnt_verified++ if $arec->{status} eq "verified";
		$cnt_nonidn++   if $arec->{status} eq "no_nidn";
		$cnt_conflict++ if $arec->{status} eq "conflict";
		$cnt_high++     if $level eq "high";

		push @items, {
			name            => $arec->{name},
			nidn            => $arec->{nidn_disp} || $arec->{nidn},
			prodi           => $top_dept,
			status          => $arec->{status},
			total           => $arec->{total},
			p1              => $arec->{p1},
			p2              => $arec->{p2},
			s1              => $arec->{s1},
			s2              => $arec->{s2},
			s3              => $arec->{s3},
			d3              => $arec->{d3},
			other           => $arec->{other},
			prodi_avg       => sprintf("%.2f", $pd_avg) + 0,
			load_ratio      => sprintf("%.2f", $ratio) + 0,
			load_level      => $level,
			unique_subjects => scalar(@ts),
			top_subjects    => \@top_subj,
		};
	}

	@items = sort { $b->{total} <=> $a->{total} || $a->{name} cmp $b->{name} } @items;
	my $matched_count = scalar(@items);
	splice(@items, $limit) if @items > $limit;

	return {
		summary => {
			total_advisors    => $matched_count,
			total_supervision => $total_links,
			verified_advisors => $cnt_verified,
			no_nidn_advisors  => $cnt_nonidn,
			conflict_advisors => $cnt_conflict,
			high_load_count   => $cnt_high,
			overload_ratio    => $overload,
		},
		prodi_list => [ sort keys %all_prodi ],
		rows       => \@items,
	};
}

sub export_analytics_csv
{
	my( $self, %params ) = @_;
	$params{limit} = 5000;
	my $data = $self->query_internal_analytics(%params);
	my $out = "advisor_name,nidn_nidk,prodi,status,total_supervised,advisor_1,advisor_2,d3_diploma,s1_skripsi,s2_tesis,s3_disertasi,other,prodi_avg,load_ratio,load_level,unique_subjects,top_subjects\n";
	for my $r (@{$data->{rows}}) {
		my $subjs = join("; ", map { $_->{label} . " (" . $_->{count} . ")" } @{$r->{top_subjects}});
		$out .= join(",", map { _csv_cell($_) } (
			$r->{name}, $r->{nidn}, $r->{prodi}, $r->{status},
			$r->{total}, $r->{p1}, $r->{p2},
			$r->{d3}, $r->{s1}, $r->{s2}, $r->{s3}, $r->{other},
			$r->{prodi_avg}, $r->{load_ratio}, $r->{load_level},
			$r->{unique_subjects}, $subjs
		)) . "\n";
	}
	return $out;
}

sub query_anomalies
{
	my( $self, %params ) = @_;
	my $dbh = $self->_dbh;
	my ($by_nidn, $conflict_nidns) = $self->_load_master_maps;
	my $type = _clean_ws($params{type} // "all");
	my $limit = int($params{limit} || 150);
	$limit = 500 if $limit > 500;

	my $rows = $dbh->selectall_arrayref(q{
		SELECT n.eprintid, n.pos, COALESCE(n.contributors_name_family, ''), COALESCE(n.contributors_name_given, ''), COALESCE(i.contributors_id, ''), COALESCE(e.department, '')
		FROM eprint_contributors_name n
		LEFT JOIN eprint_contributors_id i ON n.eprintid = i.eprintid AND n.pos = i.pos
		JOIN eprint e ON n.eprintid = e.eprintid
		WHERE e.eprint_status = 'archive'
		ORDER BY n.eprintid DESC
	});

	my @out;
	my %counts = ( placeholder => 0, invalid_len => 0, conflict => 0, unregistered => 0 );
	my $repo = $self->_repo;
	my $rel_cgi = $repo->config("rel_cgipath") || "/cgi";

	for my $r (@$rows) {
		my ($eid, $pos, $fam, $given, $cid, $dept) = (int($r->[0]), int($r->[1]), _clean_ws($r->[2]), _clean_ws($r->[3]), _clean_ws($r->[4]), _clean_ws($r->[5]));
		my $bare = $cid;
		$bare =~ s/^(nidn|nidk|nup)\s*//i;
		my $cat = "";
		if( !length($cid) || lc($cid) =~ /blm|belum|^nidn$/ ) {
			$cat = "placeholder";
		} elsif( $bare !~ /^\d{10}$/ ) {
			$cat = "invalid_len";
		} elsif( exists $conflict_nidns->{$bare} ) {
			$cat = "conflict";
		} elsif( !exists $by_nidn->{$bare} ) {
			$cat = "unregistered";
		}
		next unless $cat;
		$counts{$cat}++;
		next if $type ne "all" && $type ne $cat;
		next if @out >= $limit;
		push @out, {
			eprintid => $eid,
			pos      => $pos,
			issue    => $cat,
			raw_id   => $cid,
			name     => ($given ? "$fam, $given" : $fam),
			dept     => $dept,
			edit_url => "$rel_cgi/users/home?eprintid=$eid&screen=EPrint::Edit&stage=core#contributors",
		};
	}

	return { counts => \%counts, rows => \@out };
}

1;
