# Named-bank file layouts: sources (LEDGER 24da row 23)

Retrieved 2026-11-30. Rule: a layout is built only from a bank's public
file specification, labelled "as we read the bank's published
specification", never a claim that the bank accepts the file.

## Verdicts

| Bank | Verdict |
|---|---|
| Commercial Bank of Dubai (CBD) | SOURCED |
| Al-Ansari Exchange | NOT FOUND |
| ADCB | NOT FOUND |
| HSBC (UAE) | NOT FOUND |
| Sharjah Islamic Bank | NOT FOUND |

## CBD: SOURCED

- Document: "WPS_Format_Desc.xlsx", attachment to "Payroll File
  Format and Descriptions" (CBD iServe support portal).
- URL: https://iserve.cbd.ae/support/solutions/articles/80000952792-payroll-file-format-and-descriptions
  (attachment https://iserve.cbd.ae/helpdesk/attachments/80047635867,
  downloaded without sign-in).
- Companion rules: https://iserve.cbd.ae/support/solutions/articles/80000941904-how-to-fill-out-the-wps-salary-file-
- Retrieved: 2026-11-30.
- Fields (position, header, M/O, type, size, sample), as published:
  A EmpId M alnum 20 ABJ0091; B Employee_Name M alpha 100 "Abdul Razak
  P.T"; C Employee_Type M alpha 1 E; D Salary M numeric 6261; E
  VariablePay O numeric 1; F AccountNo M alnum 30
  AE520260000212059962501; G AGENT_BANK_RTN_CODE M alnum 30 302620122;
  H MOL_PERSONID M alnum 35 0000000481042; I Sal_Month M numeric 07; J
  Sal_Year M numeric 2018; K FromDate M date 01/07/2018; L ToDate M date
  31/07/2018; M Leave M numeric 9 (sample 0); N HousingAllowance O; O
  ConveyanceAllowance O; P MedicalAllowance O; Q AnnualPassageAllowance
  O; R OvertimeAllowance O; S AllOtherAllowance O; T LeaveEncashment O
  (each numeric 9, sample 0); U MOLID M nvarchar 70 10001076493056.
- Help article rules: heading row must not change; sheet name Sheet1;
  all columns mandatory except VariablePay and Leave; Employee_Type N
  (first time), E (existing), C (changed); Salary is net including
  variable pay; VariablePay not negative; Sal_Month two digits;
  Sal_Year four digits; dates dd/mm/yyyy; MOL_PERSONID up to 35.
- Our reading, where the document is silent or inconsistent: CSV is
  one of the listed types (xls, xlsx, csv, txt, sif) so we write CSV;
  amounts have two decimals (sample shows whole numbers); allowance
  columns are written as 0.00 when unused (the sheet marks them O, the
  article says all but two are mandatory); file name pattern
  "IR0000001123XXXXXXXXXX.SIF" is not decoded, so no name is generated.

## Al-Ansari Exchange: NOT FOUND

WPS Registration Booklet (Nov 2025) https://alansariexchange.com/wp-content/uploads/2019/10/Updated%20WPS%20BOOKLET%20NOV-2025.pdf
says the SIF is "in the format specified by Al Ansari" and "shouldn't
be altered, except the salary period and amount columns". The format
itself is not in the booklet or any public page found.

## ADCB: NOT FOUND

ADCB WPS user guide https://www.adcb.com/en/multimedia/pdfs/2026/february/wages-protection-system-en.pdf
covers portal steps only; salary-payments page returned 403. No field
list found.

## HSBC (UAE): NOT FOUND

HSBC UAE notices (connect-content.us.hsbc.com, 2016 and 2017) name SIF,
XML V3 and iFile WPS formats but give no fields; the guide is behind
HSBCnet logon. A third-party claim of 44 XLSX columns is unverified.

## Sharjah Islamic Bank: NOT FOUND

No public WPS file specification found by search.
