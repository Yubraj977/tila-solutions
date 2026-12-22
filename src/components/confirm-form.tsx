"use client";

/**
 * A form that asks "are you sure?" before running a server action.
 * With `onlyFor`, it asks only when the submit button's value matches
 * (e.g. confirm "reject" but not "approve" in a two-button form).
 */
export function ConfirmForm({
  action,
  message,
  onlyFor,
  className,
  children,
}: {
  action: (formData: FormData) => void | Promise<void>;
  message: string;
  onlyFor?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <form
      action={action}
      className={className}
      onSubmit={(e) => {
        const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
        if (onlyFor && submitter?.value !== onlyFor) return;
        if (!window.confirm(message)) e.preventDefault();
      }}
    >
      {children}
    </form>
  );
}
