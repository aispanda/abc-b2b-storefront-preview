import * as Lucide from "lucide-react";

// Registry files reference IconPlaceholder; the shadcn CLI normally
// rewrites it to the chosen icon library (lucide here).
export function IconPlaceholder({ lucide, ...props }: { lucide: string; [key: string]: unknown }) {
  const Icon = (Lucide as Record<string, React.ElementType>)[lucide]
    || (Lucide as Record<string, React.ElementType>)[lucide.replace(/Icon$/, "")]
    || Lucide.Circle;
  const { tabler, hugeicons, phosphor, remixicon, ...rest } = props as Record<string, unknown>;
  void tabler; void hugeicons; void phosphor; void remixicon;
  return <Icon {...rest} />;
}
