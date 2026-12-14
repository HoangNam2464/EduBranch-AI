/**
 * AdminRubricPage — Admin · Nghiên cứu & Rubric (Figma 10.8).
 * Routes: /admin/rubric/:caseId and /admin/rubric (no case selected).
 */
import { useState } from "react";
import { useParams } from "react-router-dom";
import { AdminCasePreviewDrawer } from "@/pages/admin/components/AdminCasePreviewDrawer";
import { RubricWorkspace } from "@/pages/rubric/RubricWorkspace";

export function AdminRubricPage() {
  const { caseId } = useParams<{ caseId?: string }>();
  const [previewOpen, setPreviewOpen] = useState(false);

  return (
    <>
      <RubricWorkspace
        role="ADMIN"
        caseId={caseId}
        onPreviewCase={caseId ? () => setPreviewOpen(true) : undefined}
      />
      <AdminCasePreviewDrawer
        open={previewOpen && Boolean(caseId)}
        onClose={() => setPreviewOpen(false)}
        caseId={caseId ?? null}
        hideRubricLink
      />
    </>
  );
}
