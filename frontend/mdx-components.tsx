import type { MDXComponents } from "mdx/types";
import { LabLink } from "@/components/lab-links";
import { Breakdown, Callout, Flow, Versus } from "@/components/mdx/blocks";
import { Clip } from "@/components/mdx/clip";
import { Quiz } from "@/components/mdx/quiz";

const components: MDXComponents = {
  Breakdown,
  Callout,
  Clip,
  Flow,
  LabLink,
  Quiz,
  Versus,
  table: (props) => (
    <div className="my-8 overflow-x-auto rounded-xl border border-line">
      <table className="w-full border-collapse text-[15px] leading-normal" {...props} />
    </div>
  ),
  th: (props) => <th className="bg-surface px-4 py-3 text-left font-semibold" {...props} />,
  td: (props) => <td className="border-t border-line px-4 py-3 align-top" {...props} />,
};

export const useMDXComponents = (): MDXComponents => components;
