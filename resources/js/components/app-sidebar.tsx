import { index as labelIndex } from '@/routes/administration/labels';
import { index as deviceIndex } from '@/routes/companies/sites/devices';
import { index as floorIndex } from '@/routes/companies/sites/floors';
import { index as rackIndex } from '@/routes/companies/sites/racks';
import { index as topologyIndex } from '@/routes/companies/sites/topology';
import { index as modelIndex } from '@/routes/device-models';
import { index as companyIndex } from '@/routes/companies';
import { Link, usePage } from '@inertiajs/react';
import {
    Layers3,
    Map as MapIcon,
    Workflow,
    Server as RackIcon,
    Network,
    Settings2,
    CircleDot,
    Shield,
    Monitor,
    BookOpen,
    Tags,
    Mail,
    Plug,
    Users,
    ArrowLeft,
    UserRound,
    ShieldCheck,
    Palette,
    Bell,
} from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { NavMain } from '@/components/nav-main';
import { SidebarNavigation } from '@/components/sidebar-navigation';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarSeparator,
} from '@/components/ui/sidebar';
import { home } from '@/routes';
import { edit as appearanceSettings } from '@/routes/appearance';
import { edit as notificationSettings } from '@/routes/notifications';
import { edit as profileSettings } from '@/routes/profile';
import { edit as securitySettings } from '@/routes/security';
import { index as administration } from '@/routes/administration';
import { index as adminUsers } from '@/routes/administration/users';
import { index as ipStatuses } from '@/routes/administration/ip-statuses';
import { index as integrations } from '@/routes/administration/integrations';
import { edit as email } from '@/routes/administration/email';
import { index as subnetIndex } from '@/routes/companies/sites/subnets';
import { index as vlanIndex } from '@/routes/companies/sites/vlans';
import { show as companySettings } from '@/routes/companies/settings';
export function AppSidebar() {
    const {
        props: { auth, companyNavigation, catalogModel, navigationArea },
        component,
    } = usePage();
    const inAdministration = navigationArea === 'administration';
    // Personal settings replace the sidebar like Administration does; the
    // session area is kept so the back link returns where the user came from.
    const inSettings = component.startsWith('settings/');
    const settingsCompany = companyNavigation?.currentCompanyId ?? null;
    const catalogActive =
        component === 'devices/models' ||
        (component === 'administration/hardware-editor' &&
            catalogModel !== undefined);
    const networkContext =
        settingsCompany && companyNavigation?.currentSiteId
            ? {
                  company: settingsCompany,
                  site: companyNavigation.currentSiteId,
              }
            : null;

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton
                            size="lg"
                            className="h-16 justify-center hover:bg-transparent active:bg-transparent"
                            asChild
                        >
                            <Link
                                href={
                                    inAdministration ? administration() : home()
                                }
                            >
                                <AppLogo className="size-12" />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <SidebarNavigation
                    key={inSettings ? 'settings' : navigationArea}
                >
                    {inSettings ? (
                        <NavMain
                            label="Impostazioni personali"
                            items={[
                                {
                                    title: 'Profilo',
                                    href: profileSettings(),
                                    icon: UserRound,
                                },
                                {
                                    title: 'Sicurezza',
                                    href: securitySettings(),
                                    icon: ShieldCheck,
                                },
                                {
                                    title: 'Aspetto',
                                    href: appearanceSettings(),
                                    icon: Palette,
                                },
                                {
                                    title: 'Notifiche',
                                    href: notificationSettings(),
                                    icon: Bell,
                                },
                            ]}
                        />
                    ) : inAdministration ? (
                        <NavMain
                            label="Amministrazione"
                            items={[
                                {
                                    title: 'Utenti',
                                    href: adminUsers(),
                                    icon: Users,
                                },
                                {
                                    title: 'Stati IP',
                                    href: ipStatuses(),
                                    icon: CircleDot,
                                },
                                {
                                    title: 'Etichette',
                                    href: labelIndex(),
                                    icon: Tags,
                                },
                                { title: 'Email', href: email(), icon: Mail },
                                {
                                    title: 'Integrazioni',
                                    href: integrations(),
                                    icon: Plug,
                                },
                            ]}
                        />
                    ) : networkContext ? (
                        <>
                            <NavMain
                                label="Rete"
                                items={[
                                    {
                                        title: 'Topologia',
                                        href: topologyIndex(networkContext),
                                        icon: Workflow,
                                        isActive: component.startsWith('topology/'),
                                    },
                                    {
                                        title: 'Subnet',
                                        href: subnetIndex(networkContext),
                                        icon: Network,
                                        isActive: component.startsWith('subnets/'),
                                    },
                                    {
                                        title: 'VLAN',
                                        href: vlanIndex(networkContext),
                                        icon: Layers3,
                                        isActive: component.startsWith('vlans/'),
                                    },
                                ]}
                            />
                            <NavMain
                                label="Inventario"
                                items={[
                                    {
                                        title: 'Dispositivi',
                                        href: deviceIndex(networkContext),
                                        icon: Monitor,
                                        isActive:
                                            component === 'devices/index' ||
                                            component === 'devices/show',
                                    },
                                    {
                                        title: 'Rack',
                                        href: rackIndex(networkContext),
                                        icon: RackIcon,
                                        isActive: component.startsWith('racks/'),
                                    },
                                    {
                                        title: 'Planimetrie',
                                        href: floorIndex(networkContext),
                                        icon: MapIcon,
                                        isActive:
                                            component.startsWith('floors/'),
                                    },
                                    {
                                        title: 'Catalogo',
                                        href: modelIndex(),
                                        icon: BookOpen,
                                        isActive: catalogActive,
                                    },
                                ]}
                            />
                        </>
                    ) : null}
                </SidebarNavigation>
            </SidebarContent>

            <SidebarFooter>
                {/* Company settings exist only in the context of a selected company. */}
                {!inSettings && !inAdministration && settingsCompany ? (
                    <NavMain
                        items={[
                            {
                                title: 'Impostazioni azienda',
                                href: companySettings(settingsCompany),
                                icon: Settings2,
                            },
                        ]}
                    />
                ) : null}
                {!inSettings && (inAdministration || settingsCompany) ? (
                    <SidebarSeparator />
                ) : null}
                {inSettings ? (
                    <NavMain
                        items={[
                            inAdministration
                                ? {
                                      title: 'Torna ad Amministrazione',
                                      href: administration(),
                                      icon: ArrowLeft,
                                  }
                                : networkContext
                                  ? {
                                        title: 'Torna all’azienda',
                                        href: subnetIndex(networkContext),
                                        icon: ArrowLeft,
                                    }
                                  : {
                                        title: 'Torna alle aziende',
                                        href: companyIndex(),
                                        icon: ArrowLeft,
                                    },
                        ]}
                    />
                ) : inAdministration ? (
                    <NavMain
                        items={[
                            {
                                title: networkContext
                                    ? 'Torna all’azienda'
                                    : 'Esci da Amministrazione',
                                href: networkContext
                                    ? subnetIndex(networkContext)
                                    : companyIndex(),
                                icon: ArrowLeft,
                            },
                        ]}
                    />
                ) : auth.user.is_superadmin ? (
                    <NavMain
                        items={[
                            {
                                title: 'Amministrazione',
                                href: administration(),
                                icon: Shield,
                            },
                        ]}
                    />
                ) : null}

                {(inSettings ||
                    inAdministration ||
                    auth.user.is_superadmin) && <SidebarSeparator />}
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
