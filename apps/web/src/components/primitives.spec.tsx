import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Button } from "./Button";
import { LinkButton } from "./LinkButton";
import { Input } from "./Input";
import { Textarea } from "./Textarea";
import { Badge } from "./Badge";
import { Label } from "./Label";
import { Skeleton } from "./Skeleton";
import { Separator } from "./Separator";
import { Avatar, AvatarFallback, AvatarImage } from "./Avatar";
import {
  Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardInputsRow, CardSubtitle, CardTitle,
} from "./Card";
import {
  Table, TableBody, TableCaption, TableCell, TableFooter, TableHead, TableHeader, TableRow,
} from "./Table";
import {
  Breadcrumb, BreadcrumbEllipsis, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator,
} from "./Breadcrumb";
import {
  Pagination, PaginationContent, PaginationEllipsis, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious,
} from "./Pagination";
import {
  Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "./Dialog";
import {
  Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger,
} from "./Sheet";
import {
  DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuShortcut, DropdownMenuSub,
  DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger,
} from "./DropdownMenu";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./Tabs";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./Tooltip";
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from "./Popover";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./Collapsible";
import { ScrollArea } from "./ScrollArea";
import { Checkbox } from "./Checkbox";
import { Switch } from "./Switch";
import { RadioGroup, RadioGroupItem } from "./RadioGroup";
import {
  Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectSeparator, SelectTrigger, SelectValue,
} from "./Select";

describe("Button", () => {
  it("WEB-24 calls onClick when used", async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Salvar</Button>);

    await userEvent.click(screen.getByRole("button", { name: "Salvar" }));

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("WEB-24 is disabled and hides its label while loading", async () => {
    const onClick = vi.fn();
    render(<Button isLoading onClick={onClick}>Salvar</Button>);

    const button = screen.getByRole("button");
    expect(button).toBeDisabled();
    expect(button).not.toHaveTextContent("Salvar");
    await userEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("WEB-24 renders its child element when asChild is set", () => {
    render(<Button asChild><a href="/x">Ir</a></Button>);

    expect(screen.getByRole("link", { name: "Ir" })).toHaveAttribute("href", "/x");
  });
});

describe("LinkButton", () => {
  it("WEB-24 links to its href", () => {
    render(<LinkButton href="/course/register" variant="outline">Novo curso</LinkButton>);

    expect(screen.getByRole("link", { name: "Novo curso" })).toHaveAttribute("href", "/course/register");
  });
});

describe("Input and Textarea", () => {
  it("WEB-22 show what the user types, with or without an icon", async () => {
    render(
      <>
        <Input placeholder="Sem ícone" />
        <Input placeholder="Com ícone" icon={<svg data-testid="icon" />} />
        <Textarea placeholder="Texto" />
      </>
    );

    await userEvent.type(screen.getByPlaceholderText("Sem ícone"), "a");
    await userEvent.type(screen.getByPlaceholderText("Com ícone"), "b");
    await userEvent.type(screen.getByPlaceholderText("Texto"), "c");

    expect(screen.getByPlaceholderText("Sem ícone")).toHaveValue("a");
    expect(screen.getByPlaceholderText("Com ícone")).toHaveValue("b");
    expect(screen.getByPlaceholderText("Texto")).toHaveValue("c");
    expect(screen.getByTestId("icon")).toBeInTheDocument();
  });
});

describe("display primitives", () => {
  it("WEB-22 render the content they receive", () => {
    render(
      <>
        <Badge variant="destructive">Inativo</Badge>
        <Label htmlFor="x">Nome</Label>
        <Skeleton data-testid="skeleton" />
        <Separator data-testid="separator" />
        <Avatar><AvatarImage src="/a.png" alt="Maria" /><AvatarFallback>MS</AvatarFallback></Avatar>
        <Card>
          <CardHeader><CardTitle>Título</CardTitle><CardSubtitle>Sub</CardSubtitle><CardDescription>Desc</CardDescription><CardAction>Ação</CardAction></CardHeader>
          <CardContent><CardInputsRow>Campos</CardInputsRow></CardContent>
          <CardFooter>Rodapé</CardFooter>
        </Card>
        <ScrollArea>Rolável</ScrollArea>
      </>
    );

    for (const text of ["Inativo", "Nome", "MS", "Título", "Sub", "Desc", "Ação", "Campos", "Rodapé", "Rolável"]) {
      expect(screen.getByText(text)).toBeInTheDocument();
    }
    expect(screen.getByTestId("skeleton")).toBeInTheDocument();
    expect(screen.getByTestId("separator")).toBeInTheDocument();
  });

  it("WEB-22 Table renders headers, rows, footer and caption", () => {
    render(
      <Table>
        <TableCaption>Alunos</TableCaption>
        <TableHeader><TableRow><TableHead>Ano</TableHead></TableRow></TableHeader>
        <TableBody><TableRow><TableCell>2024</TableCell></TableRow></TableBody>
        <TableFooter><TableRow><TableCell>Total</TableCell></TableRow></TableFooter>
      </Table>
    );

    expect(screen.getByRole("table", { name: "Alunos" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Ano" })).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "2024" })).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "Total" })).toBeInTheDocument();
  });
});

describe("Breadcrumb", () => {
  it("WEB-24 links its items and marks the current page", () => {
    render(
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem><BreadcrumbLink href="/dashboard">Dashboard</BreadcrumbLink></BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbEllipsis />
          <BreadcrumbItem><BreadcrumbPage>Cursos</BreadcrumbPage></BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
    );

    expect(screen.getByRole("link", { name: "Dashboard" })).toHaveAttribute("href", "/dashboard");
    expect(screen.getByText("Cursos")).toHaveAttribute("aria-current", "page");
  });
});

describe("Pagination", () => {
  it("WEB-24 links the previous, current and next pages", () => {
    render(
      <Pagination>
        <PaginationContent>
          <PaginationItem><PaginationPrevious href="?page=1" /></PaginationItem>
          <PaginationItem><PaginationLink href="?page=2" isActive>2</PaginationLink></PaginationItem>
          <PaginationItem><PaginationEllipsis /></PaginationItem>
          <PaginationItem><PaginationNext href="?page=3" /></PaginationItem>
        </PaginationContent>
      </Pagination>
    );

    const nav = screen.getByRole("navigation", { name: "pagination" });
    expect(within(nav).getByRole("link", { name: "Go to previous page" })).toHaveAttribute("href", "?page=1");
    expect(within(nav).getByRole("link", { name: "2" })).toHaveAttribute("aria-current", "page");
    expect(within(nav).getByRole("link", { name: "Go to next page" })).toHaveAttribute("href", "?page=3");
  });
});

describe("Dialog", () => {
  it("WEB-24 opens on its trigger and closes on its close button", async () => {
    render(
      <Dialog>
        <DialogTrigger>Abrir</DialogTrigger>
        <DialogContent>
          <DialogHeader><DialogTitle>Remover</DialogTitle><DialogDescription>Tem certeza?</DialogDescription></DialogHeader>
          <DialogFooter><DialogClose>Cancelar</DialogClose></DialogFooter>
        </DialogContent>
      </Dialog>
    );

    await userEvent.click(screen.getByRole("button", { name: "Abrir" }));
    expect(screen.getByRole("dialog", { name: "Remover" })).toHaveTextContent("Tem certeza?");

    await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
});

describe("Sheet", () => {
  it("WEB-24 opens on its trigger and closes on its close button", async () => {
    render(
      <Sheet>
        <SheetTrigger>Menu</SheetTrigger>
        <SheetContent side="left">
          <SheetHeader><SheetTitle>Navegação</SheetTitle><SheetDescription>Links</SheetDescription></SheetHeader>
          <SheetFooter><SheetClose>Fechar menu</SheetClose></SheetFooter>
        </SheetContent>
      </Sheet>
    );

    await userEvent.click(screen.getByRole("button", { name: "Menu" }));
    expect(screen.getByRole("dialog", { name: "Navegação" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Fechar menu" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
});

describe("DropdownMenu", () => {
  it("WEB-24 opens its items and calls the chosen item's onSelect", async () => {
    const onSelect = vi.fn();
    const onCheckedChange = vi.fn();
    render(
      <DropdownMenu>
        <DropdownMenuTrigger>Opções</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuLabel>Conta</DropdownMenuLabel>
          <DropdownMenuGroup>
            <DropdownMenuItem onSelect={onSelect}>Sair<DropdownMenuShortcut>⌘Q</DropdownMenuShortcut></DropdownMenuItem>
            <DropdownMenuItem variant="destructive" inset>Excluir</DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuCheckboxItem checked onCheckedChange={onCheckedChange}>Ativo</DropdownMenuCheckboxItem>
          <DropdownMenuRadioGroup value="a"><DropdownMenuRadioItem value="a">A</DropdownMenuRadioItem></DropdownMenuRadioGroup>
          <DropdownMenuSub>
            <DropdownMenuSubTrigger inset>Mais</DropdownMenuSubTrigger>
            <DropdownMenuSubContent><DropdownMenuItem>Sub item</DropdownMenuItem></DropdownMenuSubContent>
          </DropdownMenuSub>
        </DropdownMenuContent>
      </DropdownMenu>
    );

    await userEvent.click(screen.getByRole("button", { name: "Opções" }));
    expect(screen.getByText("Conta")).toBeInTheDocument();
    expect(screen.getByRole("menuitemcheckbox", { name: "Ativo" })).toBeChecked();
    expect(screen.getByRole("menuitemradio", { name: "A" })).toBeChecked();

    await userEvent.click(screen.getByRole("menuitem", { name: /Sair/ }));

    expect(onSelect).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
  });
});

describe("Tabs", () => {
  it("WEB-24 shows the content of the tab the user selects", async () => {
    render(
      <Tabs defaultValue="course">
        <TabsList>
          <TabsTrigger value="course">Curso</TabsTrigger>
          <TabsTrigger value="ingress">Ingresso</TabsTrigger>
        </TabsList>
        <TabsContent value="course">Indicadores do curso</TabsContent>
        <TabsContent value="ingress">Indicadores de ingresso</TabsContent>
      </Tabs>
    );

    expect(screen.getByText("Indicadores do curso")).toBeVisible();

    await userEvent.click(screen.getByRole("tab", { name: "Ingresso" }));

    expect(screen.getByRole("tab", { name: "Ingresso" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText("Indicadores de ingresso")).toBeInTheDocument();
    expect(screen.queryByText("Indicadores do curso")).toBeNull();
  });
});

describe("Tooltip and Popover", () => {
  it("WEB-24 Tooltip shows its content on hover", async () => {
    render(
      <TooltipProvider delayDuration={0}>
        <Tooltip>
          <TooltipTrigger>Info</TooltipTrigger>
          <TooltipContent>Explicação do indicador</TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );

    await userEvent.hover(screen.getByRole("button", { name: "Info" }));

    expect((await screen.findAllByText("Explicação do indicador")).length).toBeGreaterThan(0);
  });

  it("WEB-24 Popover shows its content on click", async () => {
    render(
      <Popover>
        <PopoverAnchor />
        <PopoverTrigger>Filtros</PopoverTrigger>
        <PopoverContent>Período</PopoverContent>
      </Popover>
    );

    await userEvent.click(screen.getByRole("button", { name: "Filtros" }));

    expect(screen.getByRole("dialog")).toHaveTextContent("Período");
  });

  it("WEB-24 Collapsible shows its content when opened", async () => {
    render(
      <Collapsible>
        <CollapsibleTrigger>Cadastros</CollapsibleTrigger>
        <CollapsibleContent>Alunos</CollapsibleContent>
      </Collapsible>
    );

    expect(screen.queryByText("Alunos")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Cadastros" }));
    expect(screen.getByText("Alunos")).toBeInTheDocument();
  });
});

describe("selection controls", () => {
  it("WEB-24 Checkbox, Switch and RadioGroup report the user's choice", async () => {
    const onCheckbox = vi.fn();
    const onSwitch = vi.fn();
    const onRadio = vi.fn();
    render(
      <>
        <Checkbox aria-label="Aceito" onCheckedChange={onCheckbox} />
        <Switch aria-label="Ativo" onCheckedChange={onSwitch} />
        <RadioGroup onValueChange={onRadio}>
          <RadioGroupItem value="first" aria-label="Primeiro" />
          <RadioGroupItem value="second" aria-label="Segundo" />
        </RadioGroup>
      </>
    );

    await userEvent.click(screen.getByRole("checkbox", { name: "Aceito" }));
    await userEvent.click(screen.getByRole("switch", { name: "Ativo" }));
    await userEvent.click(screen.getByRole("radio", { name: "Segundo" }));

    expect(onCheckbox).toHaveBeenCalledWith(true);
    expect(onSwitch).toHaveBeenCalledWith(true);
    expect(onRadio).toHaveBeenCalledWith("second");
  });

  it("WEB-24 Select reports the option the user picks", async () => {
    const onValueChange = vi.fn();
    render(
      <Select onValueChange={onValueChange}>
        <SelectTrigger><SelectValue placeholder="Ano" /></SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectLabel>Anos</SelectLabel>
            <SelectItem value="2023">2023</SelectItem>
            <SelectSeparator />
            <SelectItem value="2024">2024</SelectItem>
          </SelectGroup>
        </SelectContent>
      </Select>
    );

    await userEvent.click(screen.getByRole("combobox"));
    await userEvent.click(await screen.findByRole("option", { name: "2024" }));

    expect(onValueChange).toHaveBeenCalledWith("2024");
    expect(screen.getByRole("combobox")).toHaveTextContent("2024");
  });
});
