def is_empty_template(section) -> bool:
    """Ignore hidden, empty markup. A collapsed course can still contain data."""
    return not section.is_displayed() and not (section.get_attribute("textContent") or "").strip()
