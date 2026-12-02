"""Проверка интеграции ЛР3: существующая БД не изменяется."""
import os
import sys
from pathlib import Path
from html.parser import HTMLParser
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'zooshop.settings.dev')
import django
django.setup()
from django.test import Client
from django.urls import reverse, resolve
from django.contrib.staticfiles import finders
from django.template.loader import get_template
from apps.common.models import Contact
from apps.catalog.models import Product

class Resources(HTMLParser):
    def __init__(self):
        super().__init__()
        self.resources = []
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        key = 'href' if tag == 'link' else 'src'
        if tag in ('script', 'img', 'link') and attrs.get(key, '').startswith('/static/'):
            self.resources.append(attrs[key][8:])

client = Client()
for name in ['home', 'catalog', 'about', 'contacts', 'signup', 'employee-signup', 'employees', 'students', 'math', 'news-list', 'cart']:
    url = reverse('store:' + name)
    assert resolve(url).url_name == name
    response = client.get(url)
    assert response.status_code == 200, (name, response.status_code)
    parser = Resources(); parser.feed(response.content.decode())
    for resource in parser.resources:
        assert finders.find(resource), (name, resource)
    print('OK', url, 'static:', len(parser.resources))
for template in Path('presentation/templates').rglob('*.html'):
    get_template(str(template.relative_to('presentation/templates')))
employees = Contact.objects.filter(type='employee', is_deleted=False).count()
products = Product.objects.filter(is_deleted=False, is_active=True).count()
assert employees >= 10 and products >= 10
response = client.get(reverse('store:catalog'))
assert response.content.decode().count('class="tilt-card"') == products
assert not client.get(reverse('store:employees')).wsgi_request.user.is_authenticated
print('OK all templates; employees:', employees, 'products:', products)
