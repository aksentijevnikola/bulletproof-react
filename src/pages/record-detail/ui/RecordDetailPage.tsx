import { Link } from "@tanstack/react-router";
import { useForm } from "@tanstack/react-form";
import { useIsMutating, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import {
  getGetSampleRecordQueryKey,
  getListSampleRecordsQueryKey,
  renameSampleRecord,
  type SampleRecordListOutput,
} from "@/shared/api";
import { ErrorState } from "@/shared/ui/ErrorState";
import { LoadingState } from "@/shared/ui/LoadingState";

import { recordQueryOptions } from "../api/record-query";

const titleSchema = z.string().trim().min(1, "Enter a title").max(80, "Use 80 characters or fewer");

function validateTitle({ value }: { value: string }) {
  const result = titleSchema.safeParse(value);
  return result.success ? undefined : result.error.issues[0]?.message;
}

function RenameForm({ recordId, currentTitle }: { recordId: string; currentTitle: string }) {
  const queryClient = useQueryClient();
  const detailKey = getGetSampleRecordQueryKey(recordId);
  const saveFilter = { mutationKey: detailKey, exact: true };
  const isSaving = useIsMutating(saveFilter) > 0;
  const mutation = useMutation({
    mutationKey: detailKey,
    mutationFn: (title: string) => renameSampleRecord(recordId, title),
    onSuccess: async (record) => {
      const listKey = getListSampleRecordsQueryKey();
      await queryClient.cancelQueries({ queryKey: detailKey, exact: true });
      queryClient.setQueryData(detailKey, record);

      const filter = { queryKey: listKey, exact: true };
      const cache = queryClient.getQueryCache();
      const listQuery = cache.find(filter);
      const pendingRead = listQuery?.promise;
      const updateList = () =>
        queryClient.setQueryData<SampleRecordListOutput>(listKey, (list) => {
          if (!list?.items.some((item) => item.id === recordId)) return;
          return {
            ...list,
            items: list.items.map((item) => (item.id === recordId ? record : item)),
          };
        });

      updateList();
      // Reconcile a late response without keeping the saved form in its pending state.
      void pendingRead?.then(
        () => {
          if (cache.find(filter) === listQuery) updateList();
        },
        () => {
          // A failed or canceled list read has no successful payload to reconcile.
        },
      );
    },
  });
  const form = useForm({
    defaultValues: { title: currentTitle },
    onSubmit: async ({ value }) => {
      const title = titleSchema.safeParse(value.title);
      if (title.success) await mutation.mutateAsync(title.data);
    },
  });

  return (
    <form
      className="mt-6 space-y-3 border-t pt-6"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (!form.state.isSubmitting && !queryClient.isMutating(saveFilter)) {
          void form.handleSubmit().catch(() => {
            // Query exposes mutation failures in the form below.
          });
        }
      }}
    >
      <form.Field
        name="title"
        validators={{
          onChange: validateTitle,
          onSubmit: validateTitle,
        }}
      >
        {(field) => (
          <div>
            <label htmlFor="record-title" className="mb-2 block text-sm font-medium">
              Rename this sample
            </label>
            <input
              className="bg-background border-control-border block w-full max-w-md rounded-md border px-3 py-2"
              id="record-title"
              name={field.name}
              required
              value={field.state.value}
              maxLength={80}
              onBlur={field.handleBlur}
              onChange={(event) => {
                field.handleChange(event.target.value);
                if (mutation.isSuccess || mutation.isError) mutation.reset();
              }}
              aria-invalid={field.state.meta.errors.length > 0}
              aria-describedby={field.state.meta.errors.length > 0 ? "rename-error" : undefined}
            />
            {field.state.meta.errors.length > 0 && (
              <p id="rename-error" role="alert" className="text-destructive mt-1 text-sm">
                {field.state.meta.errors[0]}
              </p>
            )}
          </div>
        )}
      </form.Field>
      <form.Subscribe selector={(state) => state.canSubmit}>
        {(canSubmit) => (
          <button
            className="bg-primary text-primary-foreground rounded-md px-4 py-2 font-medium disabled:opacity-60"
            type="submit"
            disabled={!canSubmit || isSaving}
          >
            {isSaving ? "Saving…" : "Save name"}
          </button>
        )}
      </form.Subscribe>
      <output className="text-muted-foreground block text-sm empty:sr-only">
        {isSaving ? "Saving name…" : mutation.isSuccess ? "Name saved." : null}
      </output>
      {mutation.isError && (
        <p role="alert" className="text-destructive text-sm">
          Could not save the name. Try again.
        </p>
      )}
    </form>
  );
}

export function RecordDetailPage({ recordId }: { recordId: string }) {
  const query = useQuery(recordQueryOptions(recordId));

  return (
    <div className="max-w-3xl space-y-6 py-10 sm:py-14">
      <Link
        to="/records"
        className="text-primary inline-block min-h-6 py-1 text-sm font-medium underline"
      >
        All sample records
      </Link>
      {query.isPending ? (
        <LoadingState label="Loading sample record" />
      ) : !query.data ? (
        <ErrorState
          title="Could not load this record"
          headingLevel={1}
          description="The record may be missing, or the API response was invalid."
          onRetry={() => void query.refetch()}
        />
      ) : (
        <article className="space-y-4 rounded-md border p-4 sm:p-6">
          <h1 tabIndex={-1} className="text-3xl font-semibold tracking-tight wrap-anywhere">
            {query.data.title.trim() ? query.data.title : "Untitled sample record"}
          </h1>
          <p className="text-muted-foreground wrap-anywhere">{query.data.summary}</p>
          <p className="text-sm">
            <span className="font-medium">Status:</span>{" "}
            <span className="capitalize">{query.data.status}</span>
          </p>
          <p className="text-muted-foreground font-mono text-xs wrap-anywhere">{query.data.id}</p>
          <RenameForm key={recordId} recordId={recordId} currentTitle={query.data.title} />
          {query.isRefetchError && (
            <ErrorState
              title="Could not refresh this record"
              description="Your draft is still here."
              onRetry={() => void query.refetch()}
            />
          )}
        </article>
      )}
    </div>
  );
}
