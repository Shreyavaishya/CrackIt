
import Link from "next/link";
import { AudioLines } from "lucide-react";

interface BrandProps {
  href?: string;
}

export default function Brand({
  href = "/",
}: BrandProps) {
  return (
    <Link
      href={href}
      aria-label="CrackIt home"
      className="inline-flex w-fit items-center gap-2.5"
    >
      <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
        <AudioLines className="size-5" strokeWidth={2} />
      </span>

      <span className="text-xl font-bold tracking-tight text-foreground">
        crackit<span className="text-primary">.</span>
      </span>
    </Link>
  );
}
