# Speaker Notes

## Slide 1 - Title And Team

Open with the one-line value proposition:

"We built a climate-to-decision system that turns weather shifts into dengue outbreak risk and pharma signal alerts."

Then introduce the team fast:

- [Member 1]: ML modeling, evaluation, outbreak scoring
- [Member 2]: data pipeline, preprocessing, feature engineering
- [Member 3]: APIs, inference pipeline, deployment
- [Member 4]: product framing, dashboard story, business analysis

If you have fewer than four members, merge the cards before presenting.

## Slide 2 - Problem

Emphasize timing:

"The hardest part is not knowing dengue exists. The hardest part is acting before the outbreak spike shows up in reported cases."

Call out the WHO burden numbers and the climate angle. Judges will care that this is a real health systems problem, not a toy ML task.

## Slide 3 - Why Climate Signals Matter

Frame your feature set as biology-aware:

"Mosquito ecology responds to temperature, humidity, rainfall, and seasonality. We are not throwing random columns at a model; we are modeling the environment that drives transmission."

If asked about malaria, say:

"The same pipeline extends to malaria once a matched climate-labeled malaria dataset is integrated. The current validated benchmark is dengue."

## Slide 4 - Data And Pipeline

Walk through the stack in order:

1. historical weekly climate plus case labels
2. live weather from OpenWeather
3. preprocessing and leakage-safe temporal split
4. LSTM weather forecast
5. outbreak classifier
6. stock signal layer

Use the phrase "end-to-end and runnable" because hackathon judges care about completeness.

## Slide 5 - Feature Engineering

This is where you sound strong technically without going too deep:

"Raw rainfall alone is weak in many settings, so we engineered moisture interactions, rolling summaries, trend terms, and seasonal encodings that better capture mosquito-friendly conditions."

If judges ask why 4 weeks, say:

"It balances outbreak lead time with enough recent weather context to stay actionable."

## Slide 6 - Model Architecture

Make the hybrid logic simple:

- LSTM handles temporal weather dynamics
- XGBoost handles structured engineered outbreak features
- the combined system turns live plus forecast weather into outbreak probability and case bands

If asked why not one giant deep model:

"The hybrid design is easier to train on limited public-health data and easier to explain operationally."

## Slide 7 - Product Experience

Do not over-focus on the CLI or implementation details. Focus on the decision output:

"A public-health lead does not need raw tensors. They need probability, severity, next weeks of weather, and what action to take."

For the stock angle:

"We are not predicting stock prices directly. We are deriving watch signals for companies with relevant infectious-disease exposure."

## Slide 8 - Results

Your strongest number is ROC-AUC 0.801. Lead with that.

"On held-out future data, the classifier achieved a ROC-AUC of 0.801, while the weather LSTM reached a validation MSE of 0.410 after early stopping."

Then translate accuracy into impact:

"This is enough to create an early warning layer on top of reactive surveillance."

## Slide 9 - Ablation And Benefits

Be honest here:

"Our ablation is system-level rather than a full academic benchmark sweep. We isolate what each block contributes to operational usefulness."

That honesty will usually score better than inventing numbers.

## Slide 10 - Why We Win

Close with three words:

"Predict, explain, act."

Then frame the project as more than a model:

"This is a deployable workflow that connects climate intelligence, public-health early warning, and decision support."

## Likely Judge Questions

### Why only two cities?

Because the validated benchmark dataset is DengAI, which covers San Juan and Iquitos. The system architecture is city-extensible once matched surveillance data is available.

### Why dengue and not malaria right now?

The current production-ready prototype is dengue-first because that is the climate-linked benchmark we trained and validated against. Malaria is the next disease extension, not a fake claim in the current demo.

### Why stock signals?

Because outbreaks create procurement pressure, investor attention, and operational demand shifts. The stock layer shows commercial awareness without distracting from the public-health mission.

### What makes this different from a dashboard?

The forecast is not static reporting. It combines live weather, future weather estimation, outbreak scoring, and action-oriented outputs.
