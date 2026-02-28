from django.db.models.signals import post_save
from django.contrib.auth.models import User
from django.dispatch import receiver
from .models import Profile


@receiver(post_save, sender=User)
def create_or_save_profile(sender, instance, created, **kwargs):
    """
    Create a Profile when a new User is created.
    For existing users (e.g. created before signals were wired up),
    get_or_create is used so we never hit RelatedObjectDoesNotExist.
    """
    profile, was_created = Profile.objects.get_or_create(user=instance)
    if not was_created:
        profile.save()
