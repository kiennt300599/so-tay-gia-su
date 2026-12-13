function initResponsiveObservers() {
  let resizeRaf = null;
  const handleResize = () => {
    if (resizeRaf) cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(() => {
      drawSixMonthRevenueChart();
      updateReportPreviewScale();
    });
  };
  window.addEventListener("resize", handleResize);

  if (typeof ResizeObserver !== "undefined") {
    const chartCanvas = document.getElementById("revenueChartCanvas");
    if (chartCanvas && chartCanvas.parentElement) {
      const chartRo = new ResizeObserver(handleResize);
      chartRo.observe(chartCanvas.parentElement);
    }
    const repViewport = document.getElementById("reportPreviewViewport");
    const repCapture = document.getElementById("reportCaptureArea");
    if (repViewport) {
      const repRo = new ResizeObserver(handleResize);
      repRo.observe(repViewport);
      if (repCapture) repRo.observe(repCapture);
    }
  }
}

window.addEventListener("DOMContentLoaded", () => {
  initResponsiveObservers();
  initAppStartup();
});
