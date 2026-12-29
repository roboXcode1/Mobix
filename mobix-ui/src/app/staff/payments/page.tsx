"use client";
import { CreditCard } from "lucide-react";
import { formatDate, formatMoney } from "@/business/format";
import type { PaymentStatus } from "@/business/models";
import { nextPaymentStatuses, paymentMethodLabel } from "@/business/rules";
import { paymentService } from "@/business/services/orderService";
import { useLoad } from "@/components/hooks";
import { ConfirmButton, Empty, Load, PageHeader, Status, TableCard } from "@/components/ui";

const LABELS: Partial<Record<PaymentStatus, string>> = { Paid: "Mark paid", Failed: "Mark failed", Cancelled: "Cancel", Refunded: "Mark refunded" };

export default function StaffPaymentsPage() {
  const payments = useLoad(() => paymentService.forBranch());
  return (
    <>
      <PageHeader title="Payments" note="Check that the money arrived before marking a payment as paid." />
      <Load from={payments}>
        {(list) => list.length ? (
          <TableCard>
            <thead><tr><th>Order</th><th>Method</th><th>Transaction ID</th><th className="num">Amount</th><th>Status</th><th>Paid on</th><th><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>
              {list.map((p) => (
                <tr key={p.id}>
                  <td className="font-medium">#{p.orderId}</td><td>{paymentMethodLabel(p.paymentMethod)}</td><td>{p.transactionId ?? "None"}</td><td className="num">{formatMoney(p.amount)}</td><td><Status value={p.status} /></td><td>{p.paidAt ? formatDate(p.paidAt) : "Not paid"}</td>
                  <td><div className="flex justify-end gap-2">
                    {nextPaymentStatuses(p.status).map((status) => (
                      <ConfirmButton key={status} label={LABELS[status]!} variant={status === "Paid" ? "primary" : "secondary"} title={`${LABELS[status]}: order #${p.orderId}`} confirm={LABELS[status]!}
                        message={`${formatMoney(p.amount)} by ${paymentMethodLabel(p.paymentMethod)}. This only updates the record; no money is moved.`}
                        action={() => paymentService.updateStatus(p, status)} success={`Payment is now ${status.toLowerCase()}`} onDone={payments.reload} />
                    ))}
                  </div></td>
                </tr>
              ))}
            </tbody>
          </TableCard>
        ) : <Empty icon={CreditCard} title="No payments yet" />}
      </Load>
    </>
  );
}
