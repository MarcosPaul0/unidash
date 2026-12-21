import type { ReactNode } from "react";
import { FormProvider, useForm, type Control, type FieldValues } from "react-hook-form";

/** Renderiza campos de formulário dentro de um react-hook-form real; "Enviar" chama onSubmit com os valores. */
export function FormHarness<T extends FieldValues>({
  defaultValues,
  onSubmit = () => {},
  children,
}: {
  defaultValues: T;
  onSubmit?: (values: T) => void;
  children: (control: Control<T>) => ReactNode;
}) {
  const methods = useForm<T>({ defaultValues: defaultValues as never });

  return (
    <FormProvider {...methods}>
      <form onSubmit={methods.handleSubmit((values) => onSubmit(values as T))}>
        {children(methods.control)}
        <button type="submit">Enviar</button>
      </form>
    </FormProvider>
  );
}
