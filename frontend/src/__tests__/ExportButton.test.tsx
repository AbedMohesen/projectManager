import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { ExportButton } from '@/components/exports/ExportButton'

describe('ExportButton Component', () => {
  it('renders dual buttons variant correctly', () => {
    const handleExport = vi.fn()
    render(
      <ExportButton
        onExport={handleExport}
        variant="buttons"
        excelLabel="تصدير Excel"
        pdfLabel="تصدير PDF"
      />
    )

    expect(screen.getByText('تصدير Excel')).toBeInTheDocument()
    expect(screen.getByText('تصدير PDF')).toBeInTheDocument()
  })

  it('triggers onExport with excel format when excel button clicked', () => {
    const handleExport = vi.fn()
    render(
      <ExportButton
        onExport={handleExport}
        variant="buttons"
        excelLabel="تحميل Excel"
        pdfLabel="تحميل PDF"
      />
    )

    const excelBtn = screen.getByText('تحميل Excel').closest('button')
    expect(excelBtn).toBeInTheDocument()
    fireEvent.click(excelBtn!)
    expect(handleExport).toHaveBeenCalledWith('excel')
  })

  it('triggers onExport with pdf format when pdf button clicked', () => {
    const handleExport = vi.fn()
    render(
      <ExportButton
        onExport={handleExport}
        variant="buttons"
        excelLabel="تحميل Excel"
        pdfLabel="تحميل PDF"
      />
    )

    const pdfBtn = screen.getByText('تحميل PDF').closest('button')
    expect(pdfBtn).toBeInTheDocument()
    fireEvent.click(pdfBtn!)
    expect(handleExport).toHaveBeenCalledWith('pdf')
  })

  it('disables buttons when disabled prop is true', () => {
    const handleExport = vi.fn()
    render(
      <ExportButton
        onExport={handleExport}
        variant="buttons"
        disabled={true}
        excelLabel="تحميل Excel"
        pdfLabel="تحميل PDF"
      />
    )

    const excelBtn = screen.getByText('تحميل Excel').closest('button')
    const pdfBtn = screen.getByText('تحميل PDF').closest('button')
    expect(excelBtn).toBeDisabled()
    expect(pdfBtn).toBeDisabled()
  })

  it('shows loading state for excel export', () => {
    const handleExport = vi.fn()
    render(
      <ExportButton
        onExport={handleExport}
        variant="buttons"
        isExportingExcel={true}
      />
    )

    expect(screen.getByText('جاري إنشاء Excel...')).toBeInTheDocument()
  })

  it('shows loading state for pdf export', () => {
    const handleExport = vi.fn()
    render(
      <ExportButton
        onExport={handleExport}
        variant="buttons"
        isExportingPdf={true}
      />
    )

    expect(screen.getByText('جاري إنشاء PDF...')).toBeInTheDocument()
  })

  it('renders dropdown variant and opens options on click', () => {
    const handleExport = vi.fn()
    render(
      <ExportButton
        onExport={handleExport}
        variant="dropdown"
        excelLabel="ملف إكسل"
        pdfLabel="ملف بي دي إف"
      />
    )

    const triggerBtn = screen.getByText('تصدير البيانات')
    expect(triggerBtn).toBeInTheDocument()

    // Dropdown options should not be visible yet
    expect(screen.queryByText('خيارات التصدير الرسمية')).not.toBeInTheDocument()

    // Click trigger button
    fireEvent.click(triggerBtn)

    // Dropdown should be open
    expect(screen.getByText('خيارات التصدير الرسمية')).toBeInTheDocument()
    expect(screen.getByText('ملف إكسل')).toBeInTheDocument()
    expect(screen.getByText('ملف بي دي إف')).toBeInTheDocument()

    // Click excel option
    fireEvent.click(screen.getByText('ملف إكسل'))
    expect(handleExport).toHaveBeenCalledWith('excel')
  })
})
