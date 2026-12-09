"""Apply public photo reconciliations for the library, courtyard and connection."""
import social_roof
import social_garden
from plaza_statue import add_inscription

def apply(roots):
    social_roof.apply(roots)
    social_garden.apply(roots)
    add_inscription(roots['SITE'])
