/**
 * What an enquiry about a home page clip says. Pure, so the lead API and its
 * test share it; the clip's details come from the database, never the browser.
 */
export function videoLeadFields(
  video: { title: string; url: string },
  productNames: string[],
  visitorMessage: string | undefined
): { interest: string; message: string; source: string } {
  return {
    interest: `Video: ${video.title}`.slice(0, 100),
    message: [
      visitorMessage?.trim(),
      `About the video "${video.title}": ${video.url}`,
      productNames.length ? `Products in it: ${productNames.join(", ")}` : "",
    ]
      .filter(Boolean)
      .join("\n")
      .slice(0, 2000),
    source: "home-video",
  };
}
