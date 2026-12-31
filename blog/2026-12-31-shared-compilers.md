---
title: Sharing a compiler with a coauthor
slug: shared-compilers
description: Use one TeX Live installation to check a manuscript from two browsers.
---

You send a coauthor a draft and ask about the figure on page four. In their copy, the figure appears on page five. Before you adjust the margins, check whether you both compiled the same revision with the same fonts and packages.

<!-- truncate -->

## Check the build together

Start with the computer that produced the PDF you sent. In Chelys, start the TeX Live recipe and select the compiler marked **Chelys** in the manuscript project. Check the main file and engine, then compile the saved revision. If the log reports a missing font, check the installation inside the container. TeX Live can only use fonts available in its own environment.

Once the figure appears on page four, share the service through the project. Your coauthor can now select that compiler and build the same main file without installing TeX Live. Compare the two PDFs at the first page where the layout differed. If the figure still moves, check for unsaved edits, missing images and differences in the compiler options.

## Reproduce the result later

Your coauthor can keep editing after you stop sharing the service. To help them reproduce the layout on another computer, record the TeX Live release, engine and required fonts in the project README. Include the bibliography and any custom class files in the project and refer to them by relative path.
