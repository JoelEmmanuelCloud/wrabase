export interface PaymentExportInvoice {
  id: string;
  customerName: string;
  amount: number;
  currency: string;
}

export interface PaymentExportFile {
  fileName: string;
  content: string;
}

export interface PaymentExportAdapter {
  buildExport(invoices: PaymentExportInvoice[]): PaymentExportFile;
  notify(bankContact: string, file: PaymentExportFile): Promise<void>;
}

export class CsvPaymentExportAdapter implements PaymentExportAdapter {
  buildExport(invoices: PaymentExportInvoice[]): PaymentExportFile {
    const header = "invoice_id,customer_name,amount,currency";
    const rows = invoices.map(
      (invoice) => `${invoice.id},"${invoice.customerName.replace(/"/g, '""')}",${invoice.amount},${invoice.currency}`,
    );
    return { fileName: `payment-schedule-${Date.now()}.csv`, content: [header, ...rows].join("\n") };
  }

  async notify(_bankContact: string, _file: PaymentExportFile): Promise<void> {
    return Promise.resolve();
  }
}
