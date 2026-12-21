import { afterEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupAction, SidebarGroupContent, SidebarGroupLabel,
  SidebarHeader, SidebarInput, SidebarInset, SidebarMenu, SidebarMenuAction, SidebarMenuBadge, SidebarMenuButton,
  SidebarMenuItem, SidebarMenuSkeleton, SidebarMenuSub, SidebarMenuSubButton, SidebarMenuSubItem, SidebarRail,
  SidebarSeparator, SidebarTrigger,
} from ".";
import { SidebarProvider, useSidebar } from "./sidebar.context";

function stubWidth(width: number) {
  vi.stubGlobal("innerWidth", width);
}

function renderSidebar() {
  return render(
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader>Cabeçalho</SidebarHeader>
        <SidebarInput placeholder="Buscar" />
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Cadastros</SidebarGroupLabel>
            <SidebarGroupAction title="Adicionar">+</SidebarGroupAction>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton isActive tooltip="Ir para cursos">Cursos</SidebarMenuButton>
                  <SidebarMenuAction showOnHover>...</SidebarMenuAction>
                  <SidebarMenuBadge>3</SidebarMenuBadge>
                  <SidebarMenuSub>
                    <SidebarMenuSubItem>
                      <SidebarMenuSubButton href="/students" isActive size="sm">Alunos</SidebarMenuSubButton>
                    </SidebarMenuSubItem>
                  </SidebarMenuSub>
                </SidebarMenuItem>
                <SidebarMenuItem><SidebarMenuButton>Professores</SidebarMenuButton></SidebarMenuItem>
                <SidebarMenuSkeleton showIcon />
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
          <SidebarSeparator />
        </SidebarContent>
        <SidebarFooter>Rodapé</SidebarFooter>
        <SidebarRail />
      </Sidebar>
      <SidebarInset>
        <SidebarTrigger />
        Conteúdo
      </SidebarInset>
    </SidebarProvider>
  );
}

describe("Sidebar", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("WEB-24 renders its menu inline on desktop", () => {
    stubWidth(1280);
    renderSidebar();

    expect(screen.getByRole("button", { name: "Cursos" })).toHaveAttribute("data-active", "true");
    expect(screen.getByRole("link", { name: "Alunos" })).toHaveAttribute("href", "/students");
    for (const text of ["Cabeçalho", "Cadastros", "Professores", "Rodapé", "Conteúdo", "3"]) {
      expect(screen.getByText(text)).toBeInTheDocument();
    }
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("WEB-24 opens the menu as a sheet on mobile when the trigger is used", async () => {
    stubWidth(400);
    renderSidebar();
    expect(screen.queryByRole("dialog")).toBeNull();

    await userEvent.click(screen.getAllByRole("button", { name: "Toggle Sidebar" })[0]);

    expect(await screen.findByRole("dialog", { name: "Sidebar" })).toHaveTextContent("Cursos");
  });

  it("WEB-24 toggles the mobile sheet with Ctrl+B and Cmd+B", async () => {
    stubWidth(400);
    renderSidebar();

    fireEvent.keyDown(window, { key: "b", ctrlKey: true });
    expect(await screen.findByRole("dialog", { name: "Sidebar" })).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "b", metaKey: true });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

    fireEvent.keyDown(window, { key: "b" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("WEB-24 calls the trigger's own onClick and toggles through the rail", async () => {
    stubWidth(400);
    const onClick = vi.fn();
    const { result } = renderHook(() => useSidebar(), { wrapper: SidebarProvider });

    render(
      <SidebarProvider>
        <SidebarTrigger onClick={onClick} />
      </SidebarProvider>
    );
    await userEvent.click(screen.getByRole("button", { name: "Toggle Sidebar" }));
    expect(onClick).toHaveBeenCalledTimes(1);

    act(() => result.current.toggleSidebar());
    expect(result.current.openMobile).toBe(true);
  });

  it("WEB-24 useSidebar fails outside a SidebarProvider", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});

    expect(() => renderHook(() => useSidebar())).toThrow("useSidebar must be used within a SidebarProvider.");
  });
});
