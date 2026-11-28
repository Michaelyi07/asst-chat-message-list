import { useState } from 'react';
import { Collapse } from 'tdesign-react';

export interface ToolCallCardProps {
  /** e.g. 已查询：会员企业档案 */
  summary: string;
  paramsPreview: string;
  resultPreview: string;
}

/** Read-only tool call card: collapsed shows the summary line, expandable to inspect params & result. */
export function ToolCallCard({ summary, paramsPreview, resultPreview }: ToolCallCardProps) {
  const [expanded, setExpanded] = useState<string[]>([]);
  const onChange = (value: CollapseOnChangeValue) => {
    const arr = Array.isArray(value) ? value.map(String) : [String(value)];
    setExpanded(arr);
  };
  return (
    <div className="ac-row ac-row--tool" data-testid="msg-tool">
      <Collapse expandMutex={false} value={expanded} onChange={onChange}>
        <Collapse.Panel value="tool" header={<span data-testid="tool-summary">{summary}</span>}>
          <pre className="ac-tool-pre" data-testid="tool-params">{paramsPreview}</pre>
          <pre className="ac-tool-pre" data-testid="tool-result">{resultPreview}</pre>
        </Collapse.Panel>
      </Collapse>
    </div>
  );
}

type CollapseOnChangeValue = Parameters<NonNullable<Parameters<typeof Collapse>[0]['onChange']>>[0];
