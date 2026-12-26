/* The browser calls for platforms without a browser, such as tests. */
library;

void openLink(String address) {}

bool canInstall() => false;

void install() {}

void saveFile(String name, String text) {}

String linkFor(String code) => code;

String takeCode() => '';

String askedLanguage() => '';

void showLanguage(String language) {}

bool ownsTheSave() => true;

void reload() {}
