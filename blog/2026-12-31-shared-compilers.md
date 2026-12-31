---
title: Sharing a compiler with a coauthor
slug: shared-compilers
description: Use one TeX Live installation to check a manuscript from two browsers.
---

Two authors can edit the same manuscript and still get different page breaks. The source file travels with the project, but a font or a package installed on one computer may be missing on the other. Sharing a TeX Live service through Chelys gives both authors access to the same compiler and its installed packages.

<!-- truncate -->

## Check the build together

Start the TeX Live recipe on the computer that has the required fonts. Open the manuscript, select the compiler marked **Chelys** and check the main file and engine. Compile once before sharing the service. If the log reports a missing font, check the environment where TeX Live runs. A container has its own font directory.

Share the service with your coauthor through the project. Ask them to open the same main file, select the shared compiler and compile the saved revision. Compare the page containing the first figure and check the references at the end. A different figure position can point to a missing image, a different compiler option or a local edit that has yet to reach the other browser.

## Keep the project reproducible

Record the TeX Live release and engine in the project README. Keep the bibliography and any custom class files beside the manuscript, using relative paths. When you stop sharing the service, your coauthor keeps their project files and can choose another compiler for the next build.
