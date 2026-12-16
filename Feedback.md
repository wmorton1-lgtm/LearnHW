## Mateo's feedback:

When I select one species, I can't unselect it directly by clicking in the viewer, I'd have click in the species change. I personally would like to change it by clicking there.

As someone with no experience in evo eco, I'm kind of confused on the assignment, I think it could be more easy to understand when you go into the project what you are trying to do.

I think also there could be a way where if you click on a species, it opens a viewer that gives a lot of information on the specific animal, particularly on the particulars in the traits table.

## Phylogenetic Tree Builder — UX feedback

The branch preview is the strongest part of the widget. It names the species that would inherit a trait before you place it, and Check tree points to a specific mismatch in the evidence. Keep both. The biggest opportunity is helping a student use that evidence to make their first meaningful placement.

1. **Show the first reasoning step in the workspace.** The empty state explains where to drop a species, while the goal and the rule for grouping are spread across the introduction, the feedback strip, and How to build. Add a tiny three-species example beside the empty tree. Give two imaginary species spots and show a “Spots” marker on the branch they share. Then prompt the student to find a shared trait in the table and add their first two species.
2. **Let students cancel a selection directly on the tree.** Once a piece is selected, placement mode disables pointer input on the tree’s species labels and trait markers. That explains why clicking the selected species again in the viewer does nothing. Let the selected piece toggle off and let a click on empty canvas cancel, while keeping valid branches available for placement. Keep Cancel visible and make Escape return keyboard focus to the control that started the selection.
3. **Keep the evidence close to the tree on phones.** The narrow layout puts both trays above the workspace and the full trait table below it. A student comparing a trait has to move between three parts of the page. During trait placement, show a compact line beside the tree, such as “The table shows hair in the mouse and rabbit,” and keep the full table available for comparison.
4. **Show where to look when Check tree finds a grouping problem.** The message names one extra species and highlights a table cell, but the tree itself doesn’t highlight the group being checked. Highlight the relevant branch and the extra species, and name the species that should share the trait in the feedback. That ties the evidence to the part of the tree the student can revise.
5. **Mark the assignment complete before introducing the flip experiment.** The success message confirms correctness and immediately asks for another check. Use a clear completion message, then offer an optional experiment. “Try flipping a branch point. Which species still share that ancestor?”

Reviewed the widget source and its placement, checking, and mobile layout logic. All six tree-model tests passed. Live rendering and touch behavior were unverified, and the Impeccable detector was unavailable because its macOS engine checksum was missing.
