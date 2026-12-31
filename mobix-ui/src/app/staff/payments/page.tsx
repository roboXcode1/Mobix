"use client";
import { CreditCard, TriangleAlert } from "lucide-react";
import { formatDate, formatMoney, paidDate } from "@/business/format";
import type { Payment, PaymentStatus, RefundRequest } from "@/business/models";
import { isManager, LIMITS, nextPaymentStatuses, paymentMethodLabel } from "@/business/rules";
import { paymentService, refundService } from "@/business/services/orderService";
import { FormButton } from "@/components/form";
import { useLoad } from "@/components/hooks";
import { useSession } from "@/components/session";
import { Badge, Button, Card, ConfirmButton, Empty, LinkButton, Load, PageHeader, Status, TableCard } from "@/components/ui";

const LABELS: Partial<Record<PaymentStatus, string>> = { Paid: "Mark paid", Failed: "Mark failed", Cancelled: "Cancel", Refunded: "Mark refunded" };

/** Requests waiting for the manager's decision. */
function PendingRefunds({ requests, onDone }: { requests: RefundRequest[]; onDone: () => void }) {
  return (
    <Card className="mb-6">
      <h2 className="text-lg font-bold text-navy">Refund requests ({requests.length})</h2>
      <ul className="mt-2 divide-y divide-line">
        {requests.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-4 text-sm">
            <div className="min-w-0 flex-1 basis-64">
              <p className="font-medium">{formatMoney(r.amount)} by {paymentMethodLabel(r.paymentMethod)}, order #{r.orderId}</p>
              <p className="mt-0.5 break-words whitespace-pre-line">{r.reason}</p>
              <p className="mt-0.5 text-muted">{r.requestedByName ?? "A former employee"}, {formatDate(r.createdAt)}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <LinkButton variant="quiet" href={`/staff/orders?order=${r.orderId}`}>View order</LinkButton>
              <FormButton label="Reject" variant="secondary" title={`Reject refund: order #${r.orderId}`} submit="Reject request" success="Refund request rejected" onDone={onDone}
                fields={[{ name: "note", label: "Reason for rejecting", type: "textarea", maxLength: LIMITS.note, hint: "The employee sees this." }]} onSubmit={(v) => refundService.reject(r, v.text("note"))} />
              <FormButton label="Approve" title={`Approve refund: order #${r.orderId}`} submit={`Approve ${formatMoney(r.amount)} refund`} success="Refund approved" onDone={onDone}
                fields={[{ name: "note", label: "Note", type: "textarea", maxLength: LIMITS.note, optional: true, hint: "The payment is marked refunded. This only updates the record; no money is moved." }]} onSubmit={(v) => refundService.approve(r, v.optional("note"))} />
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

const REQUEST = {
  Pending: { label: "Refund requested", tone: "warning" },
  Approved: { label: "Refund approved", tone: "success" },
  Rejected: { label: "Refund rejected", tone: "danger" },
} as const;

/** Where the last refund request for a payment stands. */
function RequestStatus({ request }: { request: RefundRequest }) {
  return (
    <div className="mt-1.5">
      <Badge tone={REQUEST[request.status].tone}>{REQUEST[request.status].label}</Badge>
      {request.reviewNote && <p className="mt-1 w-max max-w-44 text-xs break-words whitespace-normal text-muted">{request.reviewNote}</p>}
    </div>
  );
}

function RequestRefund({ payment, onDone }: { payment: Payment; onDone: () => void }) {
  return (
    <FormButton label="Request refund" variant="secondary" title={`Request refund: order #${payment.orderId}`} submit="Send request" success="Refund request sent" onDone={onDone}
      fields={[{ name: "reason", label: "Reason", type: "textarea", maxLength: LIMITS.note, hint: `${formatMoney(payment.amount)} by ${paymentMethodLabel(payment.paymentMethod)}. A manager decides.` }]} onSubmit={(v) => refundService.request(payment, v.text("reason"))} />
  );
}

export default function StaffPaymentsPage() {
  const manager = isManager(useSession().user);
  const page = useLoad(async () => {
    const [payments, requests] = await Promise.all([paymentService.forBranch(), refundService.forBranch()]);
    return { payments, requests };
  });
  return (
    <>
      <PageHeader note="Check that the money arrived before marking a payment as paid." />
      <Load from={page}>
        {({ payments, requests }) => {
          const pending = requests?.filter((r) => r.status === "Pending") ?? [];
          return (
            <>
              {!requests && (
                <div role="status" className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-warning-tint px-4 py-2 text-sm text-warning">
                  <TriangleAlert className="size-4 shrink-0" aria-hidden="true" />
                  <p className="min-w-48 flex-1">Refund requests couldn&apos;t be loaded, so they aren&apos;t shown. The payments below are up to date.</p>
                  <Button variant="quiet" className="!px-0" onClick={page.reload}>Try again</Button>
                </div>
              )}
              {manager && pending.length > 0 && <PendingRefunds requests={pending} onDone={page.reload} />}
              {payments.length ? (
                <div className="[&_td]:!px-3.5 [&_th]:!px-3.5">
                <TableCard>
                  <thead><tr><th>Order</th><th>Method and ID</th><th className="num">Amount</th><th>Status</th><th>Paid on</th><th><span className="sr-only">Actions</span></th></tr></thead>
                  <tbody>
                    {payments.map((p) => {
                      const request = requests?.find((r) => r.paymentId === p.id);
                      return (
                      <tr key={p.id}>
                        <td className="font-medium">#{p.orderId}</td><td><p>{paymentMethodLabel(p.paymentMethod)}</p>{p.transactionId && <p className="w-max max-w-44 break-words whitespace-normal text-muted" title="Transaction ID">{p.transactionId}</p>}</td><td className="num">{formatMoney(p.amount)}</td><td><Status value={p.status} />{request && <RequestStatus request={request} />}</td><td>{paidDate(p)}</td>
                        <td><div className="ml-auto flex w-max max-w-60 flex-wrap justify-end gap-2">
                          {nextPaymentStatuses(p.status, manager).map((status) => (
                            <ConfirmButton key={status} label={LABELS[status]!} variant={status === "Paid" ? "primary" : "secondary"} title={`${LABELS[status]}: order #${p.orderId}`} confirm={LABELS[status]!}
                              message={`${formatMoney(p.amount)} by ${paymentMethodLabel(p.paymentMethod)}. This only updates the record; no money is moved.`}
                              action={() => paymentService.updateStatus(p, status)} success={`Payment is now ${status.toLowerCase()}`} onDone={page.reload} />
                          ))}
                          {!manager && requests && p.status === "Paid" && request?.status !== "Pending" && <RequestRefund payment={p} onDone={page.reload} />}
                        </div></td>
                      </tr>
                      );
                    })}
                  </tbody>
                </TableCard>
                </div>
              ) : <Empty icon={CreditCard} title="No payments yet" />}
            </>
          );
        }}
      </Load>
    </>
  );
}
