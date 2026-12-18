/**
 * Cook In — Campus Food Habits Google Form Builder
 *
 * RECOMMENDED (fastest, zero errors):
 *   Select `createFreshForm` from the Run dropdown -> Run.
 *   It creates a clean new Form in Google Drive and logs Edit URL + Share URL.
 *
 * OR to overwrite the currently open Google Form (same link):
 *   Select `createCookInForm` -> Run.
 */

function createFreshForm() {
  var form = FormApp.create('Student Food Habits Survey (2 min · Anonymous)');
  buildCookInSurvey_(form);
}

function createCookInForm() {
  var form = FormApp.getActiveForm();
  if (!form) {
    form = FormApp.create('Student Food Habits Survey (2 min · Anonymous)');
  } else {
    clearFormSafely_(form);
    form.setTitle('Student Food Habits Survey (2 min · Anonymous)');
  }
  buildCookInSurvey_(form);
}

function clearFormSafely_(form) {
  // Strip all section/choice jump targets before deleting anything,
  // otherwise FormApp throws "Invalid data updating form."
  var items = form.getItems();
  for (var i = 0; i < items.length; i++) {
    var t = items[i].getType();
    if (t === FormApp.ItemType.PAGE_BREAK) {
      items[i].asPageBreakItem().setGoToPage(FormApp.PageNavigationType.CONTINUE);
    } else if (t === FormApp.ItemType.MULTIPLE_CHOICE) {
      items[i].asMultipleChoiceItem().setChoiceValues(['_tmp']);
    } else if (t === FormApp.ItemType.LIST) {
      items[i].asListItem().setChoiceValues(['_tmp']);
    }
  }
  while (form.getItems().length > 0) {
    form.deleteItem(form.getItems().length - 1);
  }
}

function buildCookInSurvey_(form) {
  form.setDescription(
    "We're students researching how college students decide what to eat, cook, and order.\n" +
      '21 quick questions (~2 minutes). Anonymous — no login or email required.\n' +
      'Please answer about what you actually did, not what you think you should do.'
  );
  try { form.setCollectEmail(false); } catch (e) {}
  try { form.setLimitOneResponsePerUser(false); } catch (e) {}
  try { form.setAllowResponseEdits(false); } catch (e) {}
  form.setProgressBar(true);
  form.setConfirmationMessage(
    'Thank you! Your response has been recorded anonymously.'
  );

  // =========================================================================
  // SECTION 1 OF 4: ABOUT YOU (Screener)
  // =========================================================================
  form.addSectionHeaderItem().setTitle('About you');

  form
    .addTextItem()
    .setTitle('Q1. Your age')
    .setHelpText('Whole number between 17 and 30')
    .setValidation(
      FormApp.createTextValidation()
        .requireNumberBetween(17, 30)
        .setHelpText('Please enter an age between 17 and 30.')
        .build()
    )
    .setRequired(true);

  mc_(form, 'Q2. Which year are you in?', [
    '1st year',
    '2nd year',
    '3rd year',
    '4th+ year',
    'Masters / PG',
  ]);

  // Q3 branches "Family home" directly to Submit so hostellers/PG/flat data stays clean
  var qLives = form
    .addMultipleChoiceItem()
    .setTitle('Q3. Where do you live during term?')
    .setRequired(true);
  qLives.setChoices([
    qLives.createChoice('Hostel', FormApp.PageNavigationType.CONTINUE),
    qLives.createChoice('PG', FormApp.PageNavigationType.CONTINUE),
    qLives.createChoice('Shared flat', FormApp.PageNavigationType.CONTINUE),
    qLives.createChoice('Family home', FormApp.PageNavigationType.SUBMIT),
  ]);

  mc_(form, 'Q4. What cooking access do you have where you stay?', [
    'Full stove / induction + fridge',
    'Basic setup (induction / kettle, no fridge)',
    'Shared PG / hostel kitchen',
    'No cooking allowed / mess only',
  ]);

  // =========================================================================
  // SECTION 2 OF 4: THE LAST 7 DAYS & ORDERING TRIGGERS
  // =========================================================================
  form
    .addPageBreakItem()
    .setTitle('The last 7 days')
    .setHelpText('Think strictly about the last 7 days — not a typical week.');

  mc_(
    form,
    'Q5. In the last 7 days, how many times did you order food delivery (Swiggy, Zomato, etc.)?',
    ['0', '1–2', '3–4', '5–6', '7+']
  );

  form
    .addTextItem()
    .setTitle('Q6. Roughly how much did you spend on food delivery in the last 7 days (in ₹)?')
    .setHelpText('Enter a whole number in rupees (e.g. 750). Enter 0 if none.')
    .setValidation(
      FormApp.createTextValidation()
        .requireNumberBetween(0, 15000)
        .setHelpText('Please enter a whole rupee amount between 0 and 15000.')
        .build()
    )
    .setRequired(true);

  mc_(form, 'Q7. In the last 7 days, how many meals did you cook yourself?', [
    '0',
    '1–2',
    '3–4',
    '5–6',
    '7+',
  ]);

  mc_(
    form,
    'Q8. When you buy groceries (Instamart, Blinkit, Zepto, or local), do you usually know what meals they are for?',
    [
      'Yes, planned for specific meals',
      'Roughly — just staples or snacks',
      'No — mostly last-minute top-ups or cravings',
      'I rarely buy groceries',
    ]
  );

  var qTrigger = form
    .addMultipleChoiceItem()
    .setTitle('Q9. Think of your most recent delivery order. Which best describes why you ordered?')
    .setRequired(true);
  qTrigger
    .setChoiceValues([
      "Didn't know what to make",
      'Missing 1–2 ingredients at home',
      'No time / rushed',
      'Too tired to cook or clean',
      'No cooking setup / social craving',
    ])
    .showOtherOption(true);

  mc_(form, 'Q10. For that order, how long did you spend deciding before placing it?', [
    'Under 5 min',
    '5–15 min',
    '15–30 min',
    '30+ min scrolling / confused',
  ]);

  mc_(form, 'Q11. When did you decide what to eat for that meal?', [
    'Planned earlier in the day',
    'Right when I got hungry',
    'Late evening / gave up on cooking',
  ]);

  // =========================================================================
  // SECTION 3 OF 4: THE PLANNING GAP
  // =========================================================================
  form
    .addPageBreakItem()
    .setTitle('Deciding what to eat')
    .setHelpText('About evenings when you considered cooking or eating healthier.');

  mc_(
    form,
    'Q12. In the last 7 days, how many times did you want to cook (or eat homemade), but ended up ordering delivery instead?',
    ['0', '1', '2', '3', '4+']
  );

  mc_(
    form,
    "Q13. In the last 30 days, have you ordered food and later felt you didn't really need to (or could have eaten something at home)?",
    ['Yes, multiple times', 'Once or twice', 'No']
  );

  form
    .addGridItem()
    .setTitle('Q14. How much do you agree with each statement?')
    .setRows([
      'I usually end up spending more on food than I planned.',
      'I would cook more if something told me exactly what to make with what I have.',
      '10–15 minute delivery makes me skip planning my meals.',
    ])
    .setColumns(['1 (Strongly disagree)', '2', '3', '4', '5 (Strongly agree)'])
    .setRequired(true);

  // =========================================================================
  // SECTION 4 OF 4: CONCEPT CHECK & WRAP-UP
  // =========================================================================
  form
    .addPageBreakItem()
    .setTitle('A quick idea check')
    .setHelpText(
      "Imagine an assistant inside your food & grocery app that checks what's already in your kitchen, how much time you have tonight, and your budget — and gives one clear answer in 3 seconds:\n" +
        '• "Cook this tonight (you own most items, missing items priced live)" OR\n' +
        '• "Order this tonight (fits your clock/budget better)."\n' +
        'At month-end, it shows how much money you kept.'
    );

  scale_(
    form,
    'Q15. How useful does that single daily call sound on a busy weekday?',
    'Not useful at all',
    "I'd use it tonight"
  );

  mc_(
    form,
    'Q16. If it says "Cook this" and shows 2 missing ingredients (10–15 min delivery), would you add them to your cart in one tap?',
    [
      'Yes, one tap',
      'Only if missing items total under ₹100',
      "I'd check and add them myself",
      'No',
    ]
  );

  mc_(
    form,
    'Q17. If it says "Order tonight" instead, how often would you follow that recommendation?',
    ['Most of the time', 'Sometimes', "Rarely — I'd still browse myself"]
  );

  mc_(
    form,
    'Q18. What is the smallest monthly saving that would make you switch 2–3 delivery nights to cooking?',
    [
      '₹500 / month',
      '₹1,000 / month',
      '₹2,000 / month',
      '₹3,500+ / month',
      "Money isn't the blocker",
    ]
  );

  var qStop = form
    .addCheckboxItem()
    .setTitle('Q19. What would stop you from using something like this? (optional)')
    .setRequired(false);
  qStop
    .setChoiceValues([
      'Too lazy to scan or update pantry items',
      "Don't trust suggested recipes / taste",
      'Missing items + delivery fee feels pricey',
      'Too tired after classes anyway',
    ])
    .showOtherOption(true);

  form
    .addTextItem()
    .setTitle('Q20. In one line, what is the most annoying part of deciding what to eat? (optional)')
    .setRequired(false);

  form
    .addTextItem()
    .setTitle(
      'Q21. Open to a 3-day test or 10-min chat? Drop your WhatsApp number or email (optional):'
    )
    .setRequired(false);

  Logger.log('Edit URL:  ' + form.getEditUrl());
  Logger.log('Share URL: ' + form.getPublishedUrl());
}

function mc_(form, title, choices) {
  var item = form.addMultipleChoiceItem();
  item.setTitle(title).setChoiceValues(choices).setRequired(true);
  return item;
}

function scale_(form, title, lowLabel, highLabel) {
  var item = form.addScaleItem();
  item.setTitle(title).setBounds(1, 5).setLabels(lowLabel, highLabel).setRequired(true);
  return item;
}
