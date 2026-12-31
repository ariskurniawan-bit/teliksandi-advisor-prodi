package EPrints::Plugin::Screen::EPMC::TeliksandiAdvisorProdi;

use strict;
use warnings;

use EPrints::Plugin::Screen::EPMC;
our @ISA = qw( EPrints::Plugin::Screen::EPMC );

sub new
{
	my( $class, %params ) = @_;
	my $self = $class->SUPER::new( %params );
	$self->{package_name} = 'teliksandi_advisor_prodi';
	return $self;
}

sub _refresh_static_assets
{
	my( $self ) = @_;
	my $repo = $self->{repository} or return;
	my $base = $repo->config( "base_path" ) || "/usr/share/eprints3";
	my $arch_id = $repo->get_id;
	my $cmd = "$base/bin/generate_static";
	if( defined $arch_id && $arch_id =~ /^[A-Za-z0-9_-]+$/ && -x $cmd )
	{
		system( $cmd, $arch_id, "--quiet" );
	}
}

sub action_enable
{
	my( $self, $skip_reload ) = @_;
	$self->SUPER::action_enable( $skip_reload );
	my $repo = $self->{repository};
	if( $repo )
	{
		my $arch_path = $repo->config( "archiveroot" );
		for my $rel (qw(
			bin/generate_teliksandi_advisor_map
			cgi/teliksandi_advisor_lookup
			cgi/teliksandi_advisor_analytics_data
			cgi/teliksandi_advisor_map
			cgi/teliksandi_advisor_map_data
		)) {
			chmod( 0755, "$arch_path/$rel" ) if -e "$arch_path/$rel";
		}
		my $engine = eval { $repo->plugin( "Teliksandi::AdvisorProdi" ) };
		eval { $engine->ensure_tables() } if $engine;
	}
	$self->_refresh_static_assets() unless $skip_reload;
	$self->reload_config if !$skip_reload;
}

sub action_disable
{
	my( $self, $skip_reload ) = @_;
	$self->SUPER::action_disable( $skip_reload );
	$self->_refresh_static_assets() unless $skip_reload;
	$self->reload_config if !$skip_reload;
}

1;
