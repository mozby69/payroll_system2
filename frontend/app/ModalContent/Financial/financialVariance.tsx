import { useCompleteVariance, useDisplayVariance, useSaveFinalVariance } from "@/app/hooks/useVariance";
import { CompleteVarianceProp, CycleCategory } from "@/app/types/varianceType";
import EmployeeVariance from "./EmployeeVariance";
import { useRef } from "react";
import { useReactToPrint } from "react-to-print";
import SweetAlert from "@/app/components/Swal";
import { useGetCompanyByCode } from "@/app/hooks/useGeneral";
import { useAllowanceSignatories } from "@/app/hooks/useAllowance";
//import EmployeeVariance from "./EmployeeVariance";



interface Props {
  paycode: string;
  cycle: CycleCategory;
  company_id?: string;
}

type VarianceRow = {
  paycode?: string;
  basic_pay?: number;
  basic_pay_variance?: number;

  pagibig_employee?: number;
  pagibig_employer?: number;
  wtax?: number;

  sss_employee?: number;
  sss_employee_variance?: number;
  sss_employer?: number;
  sss_employer_variance?: number;

  phil_employee?: number;
  phil_employee_variance?: number;
  phil_employer?: number;
  phil_employer_variance?: number;
};

type ColumnKey =
  | "basic_pay"
  | "pagibig_employee"
  | "pagibig_employer"
  | "wtax"
  | "sss_employee"
  | "sss_employer"
  | "phil_employee"
  | "phil_employer";

interface ColumnDefinition {
  key: ColumnKey;
  label: string;
  varianceKey?: keyof VarianceRow;
}

const allColumns: ColumnDefinition[] = [
  {
    key: "basic_pay",
    label: "BASIC",
    varianceKey: "basic_pay_variance",
  },
  {
    key: "pagibig_employee",
    label: "PAG-IBIG EMPLOYEE",
  },
  {
    key: "pagibig_employer",
    label: "PAG-IBIG EMPLOYER",
  },
  {
    key: "wtax",
    label: "WITHHOLDING TAX",
  },
  {
    key: "sss_employee",
    label: "SSS EMPLOYEE",
    varianceKey: "sss_employee_variance",
  },
  {
    key: "sss_employer",
    label: "SSS EMPLOYER",
    varianceKey: "sss_employer_variance",
  },
  {
    key: "phil_employee",
    label: "PHILHEALTH EMPLOYEE",
    varianceKey: "phil_employee_variance",
  },
  {
    key: "phil_employer",
    label: "PHILHEALTH EMPLOYER",
    varianceKey: "phil_employer_variance",
  },
];

export default function FinancialVarianceModal({ paycode, cycle, company_id }: Props) {
  const { data, isLoading } = useDisplayVariance(company_id, cycle);
  const { data: all_variance } = useCompleteVariance(company_id, cycle);
  const { mutate: saveFinalVariance } = useSaveFinalVariance();
    const { data: companyData } = useGetCompanyByCode(company_id ?? "")

  const variance = data?.data;

  const rows: VarianceRow[] = variance
    ? [
      variance.older_prev,
      variance.recent_prev,
      variance.current,
      variance.variance,
    ]
    : [];

  const columns = allColumns.filter((column) => {
    return rows.some((row) => {
      const value = row[column.key];
      const varianceValue = column.varianceKey
        ? row[column.varianceKey]
        : undefined;

      return value !== undefined || varianceValue !== undefined;
    });
  });

  const getValue = (row: VarianceRow, column: ColumnDefinition) => {
    if (row.paycode === "VARIANCE" && column.varianceKey) {
      return Number(row[column.varianceKey] ?? row[column.key] ?? 0);
    }

    return Number(row[column.key] ?? 0);
  };

  const formatAmount = (value: number) => {
    const absValue = Math.abs(value).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

    return value < 0 ? `(${absValue})` : absValue;
  };


  const printRef = useRef<HTMLDivElement>(null);

const handlePrint = useReactToPrint({
  contentRef: printRef,
  documentTitle: "Deductions",
  pageStyle: `
    @page {
      size: portrait;
      margin: 10mm;
    }

    @media print {
      html,
      body {
        width: 100% !important;
        margin: 0 !important;
        padding: 0 !important;
        overflow: visible !important;
      }

      .print-area {
        width: 100% !important;
        max-width: 100% !important;
        min-width: 0 !important;
        overflow: visible !important;
      }

      .table-print-wrapper {
        width: 100% !important;
        max-width: 100% !important;
        min-width: 0 !important;
        overflow: visible !important;
      }

      table {
        width: 100% !important;
        max-width: 100% !important;
        min-width: 0 !important;
        table-layout: fixed !important;
        border-collapse: collapse !important;
        font-size: 7px !important;
      }

      th,
      td {
        padding: 3px 2px !important;
        white-space: normal !important;
        overflow-wrap: anywhere !important;
        word-break: normal !important;
        vertical-align: middle !important;
      }

      th {
        font-size: 6.5px !important;
        font-weight: 700 !important;
      }

      tr {
        break-inside: avoid !important;
        page-break-inside: avoid !important;
      }

      thead {
        display: table-header-group !important;
      }

      .overflow-x-auto,
      .overflow-auto {
        overflow: visible !important;
      }

      .min-w-max,
      .min-w-full {
        min-width: 0 !important;
      }
    }

    /* Final Variance table */
.final-variance-table {
  width: 100% !important;
  table-layout: fixed !important;
}

.final-variance-table tbody tr td:last-child {
  text-align: right !important;
  padding-right: 10px !important;
}

.final-variance-table tbody tr td:first-child {
  text-align: center !important;
}
  `,
});





  const varianceLabels: Record<keyof CompleteVarianceProp, string> = {
    final_basic_variance: "Basic Pay Variance",
    final_pagibig_employee_var: "Pag-IBIG Employee Variance",
    final_pagibig_employer_var: "Pag-IBIG Employer Variance",
    final_wtax_var: "Withholding Tax Variance",
    final_SSS_EE_var: "SSS Employee Variance",
    final_SSS_ER_var: "SSS Employer Variance",
    final_Phil_EE_var: "PhilHealth Employee Variance",
    final_Phil_ER_var: "PhilHealth Employer Variance",
  };

  const finalVarianceRows = all_variance
    ? (
      Object.entries(all_variance) as Array<
        [
          keyof CompleteVarianceProp,
          number | undefined
        ]
      >
    )
      .filter(
        (
          entry
        ): entry is [
          keyof CompleteVarianceProp,
          number
        ] => entry[1] !== undefined
      )
      .map(([key, value]) => ({
        key,
        label: varianceLabels[key],
        value,
      }))
    : [];




  const handleSaveVariance = () => {
    if (!company_id || !cycle || !paycode) {
      SweetAlert.errorAlert(
        "Missing Information",
        "Company, cycle, and paycode are required."
      );
      return;
    }

    SweetAlert.confirmationAlert("Save Variance?", "This will save variance for the current payroll date.",
      () => {
        saveFinalVariance(
          {
            company_id,
            cycle,
            paycode,
          },
          {
            onSuccess: (response) => {
              SweetAlert.successAlert("Success", response.message);
            },

            onError: (error) => {
              console.error("Unable to save variance:", error);
              SweetAlert.errorAlert("Save Failed", "Unable to save final variance.");
            },
          }
        );
      }
    );
  };



  //signatories

  const { data: signatoryResponse } = useAllowanceSignatories();

  const signatories = signatoryResponse?.data ?? [];

  // Get only VARIANCE signatories
  const varianceSignatories = signatories.filter(
    (item) => item.category === "VARIANCE" && item.isActive
  );

  const preparedBy = varianceSignatories.filter(
    (item) => item.signatory_type === "PREPARED_BY"
  );

  const checkedBy = varianceSignatories.filter(
    (item) => item.signatory_type === "CHECKED_BY"
  );

  const notedBy = varianceSignatories.filter(
    (item) => item.signatory_type === "NOTED_BY"
  );

  const approvedBy = varianceSignatories.filter(
    (item) => item.signatory_type === "APPROVED_BY"
  );


  return (
    <div className="p-1">


      <div className="py-4 flex justify-end gap-x-2">
        <button
          onClick={handleSaveVariance}
          className="bg-green-800 text-white px-8 py-2 rounded font-bold shadow hover:bg-green-700">
          Save
        </button>
        <button
          onClick={handlePrint}
          className="bg-blue-700 py-2 px-8 rounded text-white shadow font-bold hover:bg-blue-500">
          Print
        </button>

      </div>


      <div ref={printRef} className="print-deductions">

        {isLoading ? (
          <div className="text-sm text-slate-500">Loading variance...</div>
        ) : (

          <div className="overflow-x-auto px-4">
            <div className="py-8 font-bold text-xs">
              <h2 className="uppercase">{companyData?.data?.[0]?.CompanyName ?? ""}.</h2>
              <h2>PAYROLL EXPLANATION</h2>
              <h2>FOR THE PERIOD :{paycode}</h2>
            </div>

            <table className="w-full border-collapse text-sm">
              <thead>
                <tr>
                  <th className="border border-slate-400 px-3 py-2 text-left" />

                  {columns.map((column) => (
                    <th
                      key={column.key}
                      className="border border-slate-400 px-3 py-2 italic">
                      {column.label}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {rows.map((row, index) => (
                  <tr key={`${row.paycode ?? "row"}-${index}`}
                    className={row.paycode === "VARIANCE" ? "font-semibold" : ""}>
                    <td className="border border-slate-400 px-3 py-2 whitespace-nowrap italic">
                      {row.paycode ?? ""}
                    </td>

                    {columns.map((column) => (
                      <td
                        key={`${row.paycode ?? "row"}-${column.key}-${index}`}
                        className="border border-slate-400 px-3 py-2 text-right italic">
                        {formatAmount(getValue(row, column))}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>


        )}


        <div className="py-4">
          <EmployeeVariance paycode={paycode} cycle={cycle} company_id={company_id} />
        </div>




        <div className="final-variance-section px-5 pt-4">
          <h2 className="mb-3 font-semibold">
            Final Variance
          </h2>

          <table className="final-variance-table w-full border-collapse text-sm">
            <colgroup>
              <col style={{ width: "50%" }} />
              <col style={{ width: "50%" }} />
            </colgroup>

            <thead>
              <tr>
                <th className="border border-slate-400 px-3 py-2 text-center">
                  Description
                </th>

                <th className="border border-slate-400 px-3 py-2 text-center">
                  Variance
                </th>
              </tr>
            </thead>

            <tbody>
              {finalVarianceRows.map((item) => (
                <tr key={item.key}>
                  <td className="border border-slate-400 px-3 py-2 text-center">
                    {item.label}
                  </td>

                  <td
                    className="variance-amount border border-slate-400 px-3 py-2"
                    style={{
                      textAlign: "right",
                      paddingRight: "10px",
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {formatAmount(item.value)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>






               <div className="mt-4 grid grid-cols-3 px-6 py-4 text-xs">
                        {/* LEFT */}
                        <div className="justify-self-start">
                            <h2 className="font-semibold">PREPARED BY:</h2>

                            {preparedBy.map((item) => (
                            <p key={item.id} className="mt-10 uppercase">
                                {item.name}
                            </p>
                            ))}
                        </div>

                        {/* CENTER */}
                        <div className="justify-self-center">
                            <h2 className="font-semibold">CHECKED BY:</h2>

                            {checkedBy.map((item) => (
                            <p key={item.id} className="mt-10 uppercase">
                                {item.name}
                            </p>
                            ))}
                        </div>

                        {/* RIGHT */}
                        <div className="justify-self-end">
                            <h2 className="font-semibold">APPROVED BY:</h2>

                            {approvedBy.map((item) => (
                            <p key={item.id} className="mt-10 uppercase">
                                {item.name}
                            </p>
                            ))}
                        </div>
                    </div>


      </div>

    </div>
  );
}