import re


def clean_title(text):
    if not isinstance(text, str):
        return ""
    text = text.lower()
    text = re.sub(r"[^a-z0-9\s]", " ", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text


def group_rare_categories(df, category_column="category_id", min_count=50, output_column="category_grouped"):
    category_counts = df[category_column].value_counts()
    rare_categories = category_counts[category_counts < min_count].index

    df[output_column] = df[category_column].astype(object)
    df.loc[df[output_column].isin(rare_categories), output_column] = "Other"
    return df


def build_embedding_text(row, title_column="title_clean", category_column="category_grouped"):
    title = row.get(title_column) or ""
    category = row.get(category_column) or ""
    return f"{title} category {category}".strip()
