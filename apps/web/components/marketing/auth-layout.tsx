import Link from "next/link";
import { Logo } from "@/components/layout/logo";

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidthClassName?: string;
}

export function AuthLayout({ title, subtitle, children, footer, maxWidthClassName = "max-w-sm" }: AuthLayoutProps) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-surface px-4 py-12">
      <div className={`w-full ${maxWidthClassName}`}>
        <Link href="/" className="flex justify-center">
          <Logo />
        </Link>

        <div className="mt-8 rounded-lg border border-border bg-white p-7 shadow-card">
          <h1 className="text-xl font-semibold tracking-tight text-dark">{title}</h1>
          <p className="mt-1 text-sm text-muted">{subtitle}</p>

          <div className="mt-6">{children}</div>
        </div>

        {footer ? <div className="mt-6 text-center text-sm text-muted">{footer}</div> : null}
      </div>
    </div>
  );
}
