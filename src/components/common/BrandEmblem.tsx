interface BrandEmblemProps {
  sizeClass?: string;
}

export default function BrandEmblem({ sizeClass = 'h-10 w-10' }: BrandEmblemProps) {
  return (
    <img
      src="/assets/aistudio/_12-02-06.54.39_0f6873a0.jpg"
      alt="ACADET PRE JAMB CBT Logo"
      className={`${sizeClass} shrink-0 rounded-full bg-white object-contain ring-1 ring-[#0B5E2E]/20 shadow-xs`}
    />
  );
}
