"use client";

import { useParams } from "next/navigation";
import JobForm from "@/components/JobForm";
import Page from "@/components/Page";
import { Alert, Loading } from "@/components/ui";
import { useApi } from "@/lib/api";
import type { Job } from "@/lib/types";

export default function EditJobPage() {
  const { id } = useParams<{ id: string }>();
  const { data, error, loading } = useApi<{ job: Job }>(`/jobs/${id}`);
  return (
    <Page narrow role="employer" title="Edit job">
      {loading && <Loading />}
      {error && <Alert>{error}</Alert>}
      {data && <JobForm job={data.job} />}
    </Page>
  );
}
