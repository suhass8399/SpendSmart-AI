import io
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer


def format_inr(value: float) -> str:
    return f"Rs. {value:,.2f}"


def build_invoice_pdf(invoice: dict) -> bytes:
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=18 * mm,
        leftMargin=18 * mm,
        topMargin=18 * mm,
        bottomMargin=18 * mm,
        title=f"Invoice {invoice.get('invoice_number', '')}",
    )

    styles = getSampleStyleSheet()
    brand_style = ParagraphStyle(
        "BrandHeader",
        parent=styles["Heading1"],
        fontSize=20,
        textColor=colors.HexColor("#0F172A"),
        spaceAfter=2,
    )
    muted_style = ParagraphStyle(
        "Muted",
        parent=styles["Normal"],
        fontSize=9,
        textColor=colors.HexColor("#475569"),
        leading=13,
    )
    section_title = ParagraphStyle(
        "SectionTitle",
        parent=styles["Heading3"],
        fontSize=10,
        textColor=colors.HexColor("#059669"),
        spaceAfter=4,
    )

    elements = []

    # Top Header Table
    header_data = [
        [
            Paragraph("<b>SpendSmart</b>", brand_style),
            Paragraph(f"<b>TAX INVOICE</b><br/>#{invoice.get('invoice_number', '')}", ParagraphStyle("RightTitle", parent=styles["Heading2"], alignment=2, fontSize=14, textColor=colors.HexColor("#059669"))),
        ],
        [
            Paragraph(
                f"{invoice.get('business_name', 'SpendSmart')}<br/>"
                f"{invoice.get('business_address', '')}<br/>"
                + (f"GSTIN: {invoice.get('business_gstin')}" if invoice.get("business_gstin") else ""),
                muted_style,
            ),
            Paragraph(
                f"<b>Invoice Date:</b> {invoice.get('invoice_date', '')}<br/>"
                f"<b>Due Date:</b> {invoice.get('due_date', '')}<br/>"
                f"<b>Status:</b> {invoice.get('payment_status', 'Pending')}",
                ParagraphStyle("RightMeta", parent=muted_style, alignment=2),
            ),
        ],
    ]
    header_table = Table(header_data, colWidths=[95 * mm, 79 * mm])
    header_table.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
        ("LINEBELOW", (0, 1), (-1, 1), 1, colors.HexColor("#CBD5E1")),
    ]))
    elements.append(header_table)
    elements.append(Spacer(1, 10))

    # Bill To Section
    elements.append(Paragraph("BILL TO", section_title))
    bill_to_lines = [f"<b>{invoice.get('customer_name', '')}</b>"]
    if invoice.get("customer_email"):
        bill_to_lines.append(invoice["customer_email"])
    if invoice.get("customer_phone"):
        bill_to_lines.append(f"Phone: {invoice['customer_phone']}")
    if invoice.get("billing_address"):
        bill_to_lines.append(invoice["billing_address"].replace("\n", "<br/>"))
    elements.append(Paragraph("<br/>".join(bill_to_lines), muted_style))
    elements.append(Spacer(1, 14))

    # Items Table
    table_data = [["#", "Item & Description", "Qty", "Unit Price", "GST %", "Total"]]
    for idx, item in enumerate(invoice.get("items", []), start=1):
        desc = f"<b>{item.get('name', '')}</b>"
        if item.get("description"):
            desc += f"<br/><font size=8 color='#64748B'>{item['description']}</font>"
        table_data.append([
            str(idx),
            Paragraph(desc, styles["Normal"]),
            f"{item.get('quantity', 0):g}",
            format_inr(float(item.get("unit_price", 0))),
            f"{float(item.get('gst_rate', 0)):g}%",
            format_inr(float(item.get("total_amount", 0))),
        ])

    items_table = Table(table_data, colWidths=[10 * mm, 72 * mm, 16 * mm, 28 * mm, 18 * mm, 30 * mm], repeatRows=1)
    items_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0F172A")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, 0), 9),
        ("ALIGN", (2, 0), (-1, -1), "RIGHT"),
        ("ALIGN", (0, 0), (1, -1), "LEFT"),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F8FAFC")]),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#E2E8F0")),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
    ]))
    elements.append(items_table)
    elements.append(Spacer(1, 14))

    # Totals Summary Table
    totals_data = [
        ["Subtotal:", format_inr(float(invoice.get("subtotal", 0)))],
        ["GST Amount:", format_inr(float(invoice.get("gst_amount", 0)))],
        ["Discount:", f"- {format_inr(float(invoice.get('discount', 0)))}"],
        ["Grand Total:", format_inr(float(invoice.get("grand_total", 0)))],
        ["Amount Paid:", format_inr(float(invoice.get("amount_paid", 0)))],
        ["Remaining Balance:", format_inr(float(invoice.get("remaining_balance", 0)))],
    ]
    totals_table = Table(totals_data, colWidths=[134 * mm, 40 * mm])
    totals_table.setStyle(TableStyle([
        ("ALIGN", (0, 0), (-1, -1), "RIGHT"),
        ("FONTSIZE", (0, 0), (-1, -1), 9.5),
        ("TEXTCOLOR", (0, 0), (-1, -1), colors.HexColor("#1E293B")),
        ("FONTNAME", (0, 3), (-1, 3), "Helvetica-Bold"),
        ("FONTSIZE", (0, 3), (-1, 3), 11),
        ("LINEABOVE", (0, 3), (-1, 3), 1, colors.HexColor("#0F172A")),
        ("FONTNAME", (0, 5), (-1, 5), "Helvetica-Bold"),
        ("TEXTCOLOR", (0, 5), (-1, 5), colors.HexColor("#059669")),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
    ]))
    elements.append(totals_table)

    if invoice.get("notes"):
        elements.append(Spacer(1, 14))
        elements.append(Paragraph("NOTES", section_title))
        elements.append(Paragraph(invoice["notes"], muted_style))

    elements.append(Spacer(1, 20))
    elements.append(Paragraph("Generated via SpendSmart 2.0 • Thank you for your business.", muted_style))

    doc.build(elements)
    buffer.seek(0)
    return buffer.getvalue()
