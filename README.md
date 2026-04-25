# Climate Disease Stock Project

End-to-end local project for forecasting climate-driven dengue outbreak risk and generating pharmaceutical stock signals.

## Project Structure

```text
climate_disease_stock_project/
|-- .streamlit/
|   `-- config.toml
|-- data/
|   |-- raw/
|   |   |-- dengue_features_train.csv
|   |   `-- dengue_labels_train.csv
|-- models/
|-- main.py
|-- requirements.txt
|-- streamlit_app.py
|-- train.py
`-- README.md
```

## Dataset

Use a Kaggle mirror of the canonical DengAI dataset:

- https://www.kaggle.com/datasets/dipayancodes/dengue
- https://www.kaggle.com/datasets/mzhasan00/dengue/data

Direct source files used by the project:

- https://s3.amazonaws.com/drivendata/data/44/public/dengue_features_train.csv
- https://s3.amazonaws.com/drivendata/data/44/public/dengue_labels_train.csv

Preferred files to place in `data/raw/`:

- `dengue_features_train.csv`
- `dengue_labels_train.csv`

The loader also supports a single combined CSV if your Kaggle mirror packages the data in one file, as long as it contains:

- `city`
- `year`
- `weekofyear`
- `total_cases`
- the weather feature columns used in `train.py`

## Supported Live Prediction Locations

The live inference pipeline is trained for the two cities present in the dataset:

- `sj` or `san_juan`
- `iq` or `iquitos`

## Commands

Install dependencies:

```bash
python3 -m pip install --upgrade pip
python3 -m pip install -r requirements.txt
```

Train models:

```bash
python3 train.py
```

Run live prediction:

```bash
python3 main.py --city sj --api-key YOUR_OPENWEATHER_API_KEY
```

Or set an environment variable first:

```bash
export OPENWEATHER_API_KEY=YOUR_OPENWEATHER_API_KEY
python3 main.py --city iq
```

Run the Streamlit dashboard:

```bash
streamlit run streamlit_app.py
```

The dashboard now reads keys automatically from `.env` or Streamlit secrets. Start by copying `.env.example` to `.env` and filling in:

- `OPENWEATHER_API_KEY`
- `GEMINI_API_KEY`
- optional `GEMINI_MODEL`

## Final Run Path

1. Download the two DengAI files into `data/raw/`.
2. Install dependencies with `python3 -m pip install -r requirements.txt`.
3. Train once with `python3 train.py`.
4. Run CLI inference anytime with `python3 main.py --city sj --api-key YOUR_OPENWEATHER_API_KEY`.
5. Run the dashboard anytime with `streamlit run streamlit_app.py`.

## Saved Artifacts

After training, the project writes:

- `models/outbreak_model.pkl`
- `models/weather_lstm.h5`
- `models/weather_scaler.pkl`
- `models/metadata.pkl`

## Notes

- `train.py` handles preprocessing, feature engineering, outbreak-model training, LSTM weather training, and artifact saving.
- `main.py` fetches live weather from OpenWeather, forecasts future weekly weather with the saved LSTM, predicts dengue outbreak probability, and generates stock signals.
- `streamlit_app.py` provides a richer command-center dashboard with date-range historical views, live forecasting, stock intelligence, a longer Gemini executive briefing, and an AI copilot chat for follow-up questions.
- The live stock signals use outbreak intensity plus optional `yfinance` momentum data when available.

## Streamlit Deployment

For Streamlit Community Cloud:

1. Push this repository to GitHub.
2. Confirm `requirements.txt` is in the repository root.
3. Use `streamlit_app.py` as the app entrypoint.
4. Add `OPENWEATHER_API_KEY` in the Streamlit app secrets/settings.
5. Deploy.

Official references:

- https://docs.streamlit.io/deploy/streamlit-community-cloud/deploy-your-app/file-organization
- https://docs.streamlit.io/deploy/streamlit-community-cloud/deploy-your-app/secrets-management
