import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Navigate, useLocation } from "react-router";
import { z } from "zod";
import { checkAdmin, login, logout } from "@/api/admin";
import { errorKey, statusOf } from "@/api/errors";
import { useSession } from "@/api/session";
import { Field } from "@/components/field";
import { LanguageSelect } from "@/components/language-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { validationText } from "../catalog/schemas";

const schema = z.object({
  email: z.string().trim().min(1, "required").pipe(z.email("email")),
  password: z.string().min(1, "required"),
});
type Values = z.infer<typeof schema>;

/** The account and the password are right, but it may not come in here. */
class NotAdmin extends Error {}

async function signInAsAdmin({ email, password }: Values): Promise<string> {
  const token = await login(email, password);
  try {
    await checkAdmin(token);
  } catch (error) {
    // Do not leave a session behind that nobody will use.
    await logout(token).catch(() => undefined);
    throw statusOf(error) === 403 ? new NotAdmin() : error;
  }
  return token;
}

function problemOf(error: unknown) {
  if (error instanceof NotAdmin) return "login.notAdmin";
  if (statusOf(error) === 401) return "login.wrong";
  if (statusOf(error) === 403) return "login.locked";
  return errorKey(error);
}

export function LoginPage() {
  const { t } = useTranslation();
  const { state } = useLocation();
  const { token, expired, signIn } = useSession();
  const { mutate, isPending, error } = useMutation({
    mutationFn: signInAsAdmin,
    onSuccess: signIn,
  });
  const { register, handleSubmit, formState } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  });
  const title = `${t("login.title")} · ${t("app.name")}`;
  useEffect(() => {
    document.title = title;
  }, [title]);

  if (token) {
    const from: unknown = state?.from;
    return <Navigate to={typeof from === "string" ? from : "/"} replace />;
  }

  const problem = error ? t(problemOf(error)) : expired ? t("login.expired") : undefined;
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-6 p-6">
      <div>
        <img src="/logo.png" alt="" className="mb-4 size-12" />
        <h1 className="text-2xl font-semibold">{t("login.title")}</h1>
        <p className="mt-1 text-muted">{t("login.hint")}</p>
      </div>
      <form
        noValidate
        className="space-y-4"
        onSubmit={(event) => void handleSubmit((values) => mutate(values))(event)}
      >
        {problem && (
          <p role="alert" className="rounded-md border border-danger px-3 py-2 text-danger">
            {problem}
          </p>
        )}
        <Field label={t("login.email")} error={validationText(t, formState.errors.email?.message)}>
          {(control) => (
            <Input
              type="email"
              autoComplete="username"
              autoFocus
              {...control}
              {...register("email")}
            />
          )}
        </Field>
        <Field
          label={t("login.password")}
          error={validationText(t, formState.errors.password?.message)}
        >
          {(control) => (
            <Input
              type="password"
              autoComplete="current-password"
              {...control}
              {...register("password")}
            />
          )}
        </Field>
        <Button type="submit" className="w-full" disabled={isPending}>
          {isPending ? t("login.submitting") : t("login.submit")}
        </Button>
      </form>
      <LanguageSelect />
    </main>
  );
}
