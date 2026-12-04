import { Link, useRouterState } from "@tanstack/react-router";
import {
  Accessibility,
  Bell,
  BrainCircuit,
  Building2,
  ChevronRight,
  ClipboardCheck,
  Cpu,
  FileBarChart,
  History,
  Info,
  LayoutDashboard,
  Map as MapIcon,
  Radio,
  ShieldAlert,
  Siren,
  UserCog,
  type LucideIcon,
} from "lucide-react";
import type { CSSProperties, ReactNode } from "react";

import { EmitAlertButton } from "@/components/alerts/EmitAlertButton";
import { OperatorAccess } from "@/components/auth/OperatorAccess";
import { HelpCenter } from "@/components/help/HelpCenter";
import { NotificationCenter } from "@/components/notifications/NotificationCenter";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { useMonitoring } from "@/context/MonitoringContext";

type NavItem = { title: string; url: string; icon: LucideIcon };

const NAV = [
  {
    label: "Monitoramento",
    items: [
      { title: "Visão geral", url: "/", icon: LayoutDashboard },
      { title: "Mapa", url: "/mapa", icon: MapIcon },
      { title: "Localidades", url: "/localidades", icon: Building2 },
      { title: "Sensores", url: "/sensores", icon: Cpu },
    ],
  },
  {
    label: "Registros",
    items: [
      { title: "Alertas", url: "/alertas", icon: Bell },
      { title: "Ocorrências", url: "/ocorrencias", icon: Siren },
      { title: "Histórico", url: "/historico", icon: History },
      { title: "Relatórios", url: "/relatorios", icon: FileBarChart },
    ],
  },
  {
    label: "Apoio técnico",
    items: [
      { title: "Apoio à decisão", url: "/apoio-decisao", icon: ShieldAlert },
      { title: "Análises", url: "/central-inteligencia", icon: BrainCircuit },
    ],
  },
] satisfies { label: string; items: NavItem[] }[];

const PROJECT_PAGES = [
  { title: "Acessibilidade", url: "/acessibilidade", icon: Accessibility },
  { title: "Sobre o projeto", url: "/sobre", icon: Info },
] satisfies NavItem[];

const OPERATOR_PAGE = { title: "Operação", url: "/operacao", icon: ClipboardCheck };
const ADMIN_PAGE = { title: "Administração", url: "/administracao", icon: UserCog };

function matches(pathname: string, url: string) {
  return pathname === url || (url !== "/" && pathname.startsWith(url + "/"));
}

function NavLinks({ items, pathname }: { items: NavItem[]; pathname: string }) {
  const { setOpenMobile } = useSidebar();
  return (
    <SidebarMenu>
      {items.map((item) => {
        const active = matches(pathname, item.url);
        return (
          <SidebarMenuItem key={item.url}>
            <SidebarMenuButton asChild isActive={active} tooltip={item.title}>
              <Link
                to={item.url}
                onClick={() => setOpenMobile(false)}
                aria-current={pathname === item.url ? "page" : undefined}
              >
                <item.icon aria-hidden="true" />
                <span>{item.title}</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        );
      })}
    </SidebarMenu>
  );
}

function AppSidebar({ pathname }: { pathname: string }) {
  const { isOperator, isAdmin } = useMonitoring();
  const { setOpenMobile } = useSidebar();
  const operations = [...(isOperator ? [OPERATOR_PAGE] : []), ...(isAdmin ? [ADMIN_PAGE] : [])];

  return (
    <Sidebar collapsible="icon" className="app-sidebar">
      <SidebarHeader className="app-brand">
        <Link
          to="/"
          onClick={() => setOpenMobile(false)}
          aria-label="ProTerra, visão geral"
          className="app-brand-link"
        >
          <img src="/proterra-favicon.svg" width="38" height="38" alt="" />
          <span className="app-brand-name group-data-[collapsible=icon]:hidden">ProTerra</span>
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <nav aria-label="Menu principal">
          {NAV.map(({ label, items }) => (
            <SidebarGroup key={label}>
              <SidebarGroupLabel>{label}</SidebarGroupLabel>
              <SidebarGroupContent>
                <NavLinks items={items} pathname={pathname} />
              </SidebarGroupContent>
            </SidebarGroup>
          ))}
          {operations.length > 0 && (
            <SidebarGroup>
              <SidebarGroupLabel>Área restrita</SidebarGroupLabel>
              <SidebarGroupContent>
                <NavLinks items={operations} pathname={pathname} />
              </SidebarGroupContent>
            </SidebarGroup>
          )}
        </nav>
      </SidebarContent>
      <SidebarFooter className="app-sidebar-footer">
        <NavLinks items={PROJECT_PAGES} pathname={pathname} />
        <div className="app-program group-data-[collapsible=icon]:hidden">
          <span>INTEGRA SENAI</span>
          <span>Projeto de inovação aberta</span>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}

function TopBar({ pathname }: { pathname: string }) {
  const { mode } = useMonitoring();
  const sections = [
    ...NAV,
    { label: "Projeto", items: PROJECT_PAGES },
    {
      label: "Área restrita",
      items: [OPERATOR_PAGE, ADMIN_PAGE],
    },
  ];
  const section = sections.find(({ items }) => items.some((item) => matches(pathname, item.url)));
  const page = section?.items.find((item) => matches(pathname, item.url));

  return (
    <header className="app-topbar">
      <SidebarTrigger className="app-sidebar-trigger" aria-label="Alternar menu principal" />
      <Link to="/" className="app-mobile-brand">
        <img src="/proterra-favicon.svg" alt="" width="25" height="25" />
        ProTerra
      </Link>
      <div className="app-breadcrumb">
        {section && (
          <>
            <span>{section.label}</span>
            <ChevronRight size={14} aria-hidden="true" />
          </>
        )}
        <strong>{page?.title ?? "ProTerra"}</strong>
      </div>
      <div className="app-topbar-actions">
        {mode === "simulacao" && (
          <span className="app-demo-label">
            <Radio size={14} aria-hidden="true" /> Simulação
          </span>
        )}
        <HelpCenter />
        <NotificationCenter />
        <OperatorAccess />
      </div>
    </header>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  return (
    <SidebarProvider
      style={{ "--sidebar-width": "14rem", "--sidebar-width-icon": "3.5rem" } as CSSProperties}
    >
      <a href="#conteudo-principal" className="app-skip-link">
        Ir para o conteúdo
      </a>
      <AppSidebar pathname={pathname} />
      <div className="app-body">
        <TopBar pathname={pathname} />
        <main tabIndex={-1} id="conteudo-principal" className="app-main">
          {children}
        </main>
      </div>
      <EmitAlertButton />
    </SidebarProvider>
  );
}
